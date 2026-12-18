export interface LocalizacaoGeograficaAproximada {
  readonly paisCodigo: string;
  readonly paisNome: string;
  readonly regiao?: string;
  readonly cidade?: string;
}

/**
 * Porta de domínio para resolução de localização aproximada a partir de um IP
 * em memória, sem persistência ou retenção do endereço IP.
 */
export interface ResolvedorGeolocalizacaoIp {
  resolverPorIp(ip: string): Promise<LocalizacaoGeograficaAproximada | null>;
}

export interface MetricaGeograficaPaisDiaria {
  readonly codigo: string;
  readonly nome: string;
  readonly sessoesUnicas: number;
}

export interface MetricaGeograficaCidadeDiaria {
  readonly nome: string;
  readonly regiao?: string;
  readonly paisCodigo: string;
  readonly sessoesUnicas: number;
}

export interface MetricasGeograficasDiarias {
  readonly dataIso: string;
  readonly totalSessoesComLocalizacao?: number;
  readonly porPais?: Readonly<Record<string, MetricaGeograficaPaisDiaria>>;
  readonly porCidade?: Readonly<Record<string, MetricaGeograficaCidadeDiaria>>;
  readonly atualizadoEmIso?: string;
}

export interface ItemRankingGeografico {
  readonly chave: string;
  readonly rotulo: string;
  readonly subtitulo?: string;
  readonly paisCodigo?: string;
  readonly regiao?: string;
  readonly sessoesUnicas: number;
  readonly percentual: number;
}

export interface GrupoPaisGeografico {
  readonly chave: string;
  readonly paisCodigo: string;
  readonly paisNome: string;
  readonly sessoesUnicas: number;
  readonly percentual: number;
  readonly cidades: readonly ItemRankingGeografico[];
  readonly totalCidades: number;
}

export interface ResumoMetricasGeograficasPeriodo {
  readonly totalSessoesComLocalizacao: number;
  readonly paises: readonly ItemRankingGeografico[];
  readonly cidades: readonly ItemRankingGeografico[];
}

const CHAVES_RESERVADAS = new Set(["__proto__", "constructor", "prototype"]);

/**
 * Gera uma chave segura para mapas no Firestore (`^[a-z0-9_]+$`),
 * evitando caracteres proibidos (`. / # $ [ ]`) e chaves reservadas.
 */
export function normalizarChaveGeografica(valor: string): string {
  const normalizada = valor
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "_")
    .replace(/^_+|_+$/g, "")
    .slice(0, 64);

  if (!normalizada || CHAVES_RESERVADAS.has(normalizada)) {
    return "desconhecido";
  }

  return normalizada;
}

export function consolidarMetricasGeograficas(
  registros: readonly MetricasGeograficasDiarias[],
): ResumoMetricasGeograficasPeriodo {
  const mapaPaises = new Map<string, { codigo: string; rotulo: string; sessoesUnicas: number }>();
  const mapaCidades = new Map<
    string,
    { rotulo: string; subtitulo?: string; paisCodigo: string; regiao?: string; sessoesUnicas: number }
  >();

  let totalSessoesComLocalizacao = 0;

  for (const registro of registros) {
    let sessoesNoDiaPaises = 0;

    if (registro.porPais) {
      for (const [chave, dados] of Object.entries(registro.porPais)) {
        const qtd = typeof dados?.sessoesUnicas === "number" ? dados.sessoesUnicas : 0;
        if (qtd <= 0) continue;
        sessoesNoDiaPaises += qtd;

        const atual = mapaPaises.get(chave);
        if (atual) {
          atual.sessoesUnicas += qtd;
        } else {
          mapaPaises.set(chave, {
            codigo: dados.codigo || chave.toUpperCase(),
            rotulo: dados.nome || dados.codigo || chave,
            sessoesUnicas: qtd,
          });
        }
      }
    }

    const totalDia =
      typeof registro.totalSessoesComLocalizacao === "number" &&
      registro.totalSessoesComLocalizacao > 0
        ? registro.totalSessoesComLocalizacao
        : sessoesNoDiaPaises;

    totalSessoesComLocalizacao += totalDia;

    if (registro.porCidade) {
      for (const [chave, dados] of Object.entries(registro.porCidade)) {
        const qtd = typeof dados?.sessoesUnicas === "number" ? dados.sessoesUnicas : 0;
        if (qtd <= 0) continue;

        const subtitulo = [dados.regiao, dados.paisCodigo].filter(Boolean).join(" • ") || undefined;
        const atual = mapaCidades.get(chave);
        if (atual) {
          atual.sessoesUnicas += qtd;
        } else {
          mapaCidades.set(chave, {
            rotulo: dados.nome || chave,
            ...(subtitulo ? { subtitulo } : {}),
            paisCodigo: dados.paisCodigo,
            ...(dados.regiao ? { regiao: dados.regiao } : {}),
            sessoesUnicas: qtd,
          });
        }
      }
    }
  }

  const basePercentual = totalSessoesComLocalizacao > 0 ? totalSessoesComLocalizacao : 1;

  const paises: ItemRankingGeografico[] = Array.from(mapaPaises.entries())
    .map(([chave, item]) => ({
      chave,
      rotulo: item.rotulo,
      paisCodigo: item.codigo,
      sessoesUnicas: item.sessoesUnicas,
      percentual: Math.round((item.sessoesUnicas / basePercentual) * 1000) / 10,
    }))
    .sort((a, b) => b.sessoesUnicas - a.sessoesUnicas);

  const cidades: ItemRankingGeografico[] = Array.from(mapaCidades.entries())
    .map(([chave, item]) => ({
      chave,
      rotulo: item.rotulo,
      ...(item.subtitulo ? { subtitulo: item.subtitulo } : {}),
      paisCodigo: item.paisCodigo,
      ...(item.regiao ? { regiao: item.regiao } : {}),
      sessoesUnicas: item.sessoesUnicas,
      percentual: Math.round((item.sessoesUnicas / basePercentual) * 1000) / 10,
    }))
    .sort((a, b) => b.sessoesUnicas - a.sessoesUnicas);

  return {
    totalSessoesComLocalizacao,
    paises,
    cidades,
  };
}

export function agruparMetricasPorPais(
  resumo: ResumoMetricasGeograficasPeriodo,
): readonly GrupoPaisGeografico[] {
  const cidadesPorPais = new Map<string, ItemRankingGeografico[]>();

  for (const cidade of resumo.cidades) {
    const codigo = (cidade.paisCodigo || "").toUpperCase();
    const lista = cidadesPorPais.get(codigo) ?? [];
    lista.push(cidade);
    cidadesPorPais.set(codigo, lista);
  }

  return resumo.paises.map((pais) => {
    const codigo = (pais.paisCodigo || pais.chave).toUpperCase();
    const cidades = cidadesPorPais.get(codigo) ?? [];
    return {
      chave: pais.chave,
      paisCodigo: codigo,
      paisNome: pais.rotulo,
      sessoesUnicas: pais.sessoesUnicas,
      percentual: pais.percentual,
      cidades,
      totalCidades: cidades.length,
    };
  });
}

