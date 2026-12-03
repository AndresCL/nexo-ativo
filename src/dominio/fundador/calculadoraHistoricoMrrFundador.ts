import type { SituacaoCobrancaAsaas } from "../assinaturas/tiposAssinaturaAsaas";
import type { PontoHistoricoMrrMensal } from "./tiposPainelFundador";

export interface CobrancaParaHistoricoMrr {
  readonly assinaturaAsaasId?: string;
  readonly parcelamentoAsaasId?: string;
  readonly mesesCobertura?: number;
  readonly valorCentavos: number;
  readonly valorLiquidoCentavos?: number;
  readonly situacao: SituacaoCobrancaAsaas | string;
  readonly dataVencimentoIso?: string;
  readonly dataPagamentoIso?: string;
}

export interface ParametrosCalculoHistoricoMrr {
  readonly cobrancas: readonly CobrancaParaHistoricoMrr[];
  readonly mrrLiquidoAtualCentavos: number;
  readonly mrrBrutoAtualCentavos: number;
  readonly dataReferencia?: Date;
  readonly quantidadeMeses?: number;
}

const MESES_ABREVIADOS_PT = [
  "jan",
  "fev",
  "mar",
  "abr",
  "mai",
  "jun",
  "jul",
  "ago",
  "set",
  "out",
  "nov",
  "dez",
] as const;

const SITUACOES_PAGAS: ReadonlySet<string> = new Set(["RECEIVED", "CONFIRMED"]);

function extrairAnoMesCompetencia(dataIso?: string): string | null {
  if (!dataIso || typeof dataIso !== "string") {
    return null;
  }
  const match = /^(\d{4})-(\d{2})/.exec(dataIso.trim());
  if (!match) {
    return null;
  }
  return `${match[1]}-${match[2]}`;
}

export function formatarRotuloAnoMes(anoMes: string): string {
  const [anoStr, mesStr] = anoMes.split("-");
  const indiceMes = Number(mesStr) - 1;
  const nomeMes = MESES_ABREVIADOS_PT[indiceMes] ?? mesStr ?? "";
  const anoCurto = (anoStr ?? "").slice(-2);
  return `${nomeMes}/${anoCurto}`;
}

function gerarListaUltimosMeses(dataReferencia: Date, quantidadeMeses: number): readonly string[] {
  const total = Math.max(1, Math.min(24, Math.floor(quantidadeMeses)));
  const anoBase = dataReferencia.getUTCFullYear();
  const mesBase = dataReferencia.getUTCMonth(); // 0..11
  const meses: string[] = [];

  for (let deslocamento = total - 1; deslocamento >= 0; deslocamento -= 1) {
    const data = new Date(Date.UTC(anoBase, mesBase - deslocamento, 1));
    const ano = data.getUTCFullYear();
    const mes = String(data.getUTCMonth() + 1).padStart(2, "0");
    meses.push(`${ano}-${mes}`);
  }

  return meses;
}

function avancarAnoMes(anoMes: string, deslocamentoMeses: number): string {
  const [anoStr, mesStr] = anoMes.split("-");
  const ano = Number(anoStr);
  const mes = Number(mesStr);
  if (!Number.isFinite(ano) || !Number.isFinite(mes)) return anoMes;
  const data = new Date(Date.UTC(ano, mes - 1 + deslocamentoMeses, 1));
  return `${data.getUTCFullYear()}-${String(data.getUTCMonth() + 1).padStart(2, "0")}`;
}

/**
 * Consolida a série histórica mensal de MRR (líquido e bruto) dos últimos N meses.
 * - Considera cobranças recorrentes (`assinaturaAsaasId`), parceladas (`parcelamentoAsaasId`) ou de plano (`mesesCobertura >= 1`) pagas (`RECEIVED` ou `CONFIRMED`).
 * - Rateia cobranças à vista de 6/12 meses pelos meses de cobertura para evitar picos falsos no gráfico.
 * - No mês atual, garante piso igual ao MRR recorrente ativo para evitar falsa queda no início do mês.
 */
export function calcularSerieHistoricaMrrMensal(
  parametros: ParametrosCalculoHistoricoMrr,
): readonly PontoHistoricoMrrMensal[] {
  const dataReferencia = parametros.dataReferencia ?? new Date();
  const quantidadeMeses = parametros.quantidadeMeses ?? 6;
  const meses = gerarListaUltimosMeses(dataReferencia, quantidadeMeses);
  const anoMesAtual = meses[meses.length - 1] ?? "";

  const acumuladoPorMes = new Map<
    string,
    { bruto: number; liquido: number; quantidade: number }
  >();
  for (const anoMes of meses) {
    acumuladoPorMes.set(anoMes, { bruto: 0, liquido: 0, quantidade: 0 });
  }

  for (const cobranca of parametros.cobrancas) {
    const ehCobrancaPlano = Boolean(
      cobranca.assinaturaAsaasId ||
        cobranca.parcelamentoAsaasId ||
        (typeof cobranca.mesesCobertura === "number" && cobranca.mesesCobertura >= 1),
    );
    if (!ehCobrancaPlano || !SITUACOES_PAGAS.has(cobranca.situacao)) {
      continue;
    }

    const anoMesInicial =
      extrairAnoMesCompetencia(cobranca.dataVencimentoIso) ??
      extrairAnoMesCompetencia(cobranca.dataPagamentoIso);
    if (!anoMesInicial) {
      continue;
    }

    const mesesCobertura =
      typeof cobranca.mesesCobertura === "number" &&
      Number.isFinite(cobranca.mesesCobertura) &&
      cobranca.mesesCobertura > 1
        ? Math.round(cobranca.mesesCobertura)
        : 1;

    const brutoTotal =
      Number.isFinite(cobranca.valorCentavos) && cobranca.valorCentavos > 0
        ? Math.round(cobranca.valorCentavos)
        : 0;
    const liquidoTotal =
      typeof cobranca.valorLiquidoCentavos === "number" &&
      Number.isFinite(cobranca.valorLiquidoCentavos) &&
      cobranca.valorLiquidoCentavos > 0
        ? Math.round(cobranca.valorLiquidoCentavos)
        : brutoTotal;

    const brutoMensal = Math.round(brutoTotal / mesesCobertura);
    const liquidoMensal = Math.round(liquidoTotal / mesesCobertura);

    for (let i = 0; i < mesesCobertura; i += 1) {
      const anoMesAlvo = i === 0 ? anoMesInicial : avancarAnoMes(anoMesInicial, i);
      const balde = acumuladoPorMes.get(anoMesAlvo);
      if (!balde) {
        continue;
      }
      balde.bruto += brutoMensal;
      balde.liquido += liquidoMensal;
      balde.quantidade += 1;
    }
  }

  return meses.map((anoMes) => {
    const balde = acumuladoPorMes.get(anoMes) ?? { bruto: 0, liquido: 0, quantidade: 0 };
    const ehMesAtual = anoMes === anoMesAtual;

    const mrrBrutoCentavos = ehMesAtual
      ? Math.max(balde.bruto, Math.max(0, Math.round(parametros.mrrBrutoAtualCentavos)))
      : balde.bruto;
    const mrrLiquidoCentavos = ehMesAtual
      ? Math.max(balde.liquido, Math.max(0, Math.round(parametros.mrrLiquidoAtualCentavos)))
      : balde.liquido;
    const taxasAsaasCentavos = Math.max(0, mrrBrutoCentavos - mrrLiquidoCentavos);

    return {
      anoMes,
      rotuloMes: formatarRotuloAnoMes(anoMes),
      mrrLiquidoCentavos,
      mrrBrutoCentavos,
      taxasAsaasCentavos,
      quantidadeCobrancas: balde.quantidade,
      mesAtual: ehMesAtual,
    };
  });
}

