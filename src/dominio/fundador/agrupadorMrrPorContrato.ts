export interface ItemOrganizacaoParaAgrupamentoMrr {
  readonly situacao: string;
  readonly situacaoAssinatura?: string;
  readonly origemAssinatura?: string;
  readonly valorMensalCentavos?: number;
  readonly rotuloContrato?: string;
  readonly rotuloContratoAssinatura?: string;
}

export interface GrupoMrrPorContrato {
  readonly chave: string;
  readonly rotuloContrato: string;
  readonly valorMensalCentavos: number;
  readonly quantidade: number;
  readonly mrrTotalCentavos: number;
  readonly percentualMrr: number;
}

/**
 * Agrupa assinaturas pagantes ativas por faixa de valor mensal e tipo de contrato
 * (ex: R$ 67,00/mês · Mensal, R$ 87,00/mês · Semestral 6x).
 */
export function agruparMrrPorContrato(
  organizacoes: readonly ItemOrganizacaoParaAgrupamentoMrr[],
): readonly GrupoMrrPorContrato[] {
  const mapa = new Map<
    string,
    {
      rotuloContrato: string;
      valorMensalCentavos: number;
      quantidade: number;
      mrrTotalCentavos: number;
    }
  >();

  let mrrGeralCentavos = 0;

  for (const org of organizacoes) {
    if (
      org.situacao !== "ativa" ||
      org.situacaoAssinatura !== "ativa" ||
      org.origemAssinatura !== "gateway"
    ) {
      continue;
    }

    const valorMensalCentavos =
      typeof org.valorMensalCentavos === "number" &&
        Number.isFinite(org.valorMensalCentavos) &&
        org.valorMensalCentavos > 0
        ? Math.round(org.valorMensalCentavos)
        : 0;

    if (valorMensalCentavos <= 0) {
      continue;
    }

    const rotuloContrato =
      org.rotuloContratoAssinatura?.trim() || org.rotuloContrato?.trim() || "Mensal";
    const chave = `${valorMensalCentavos}::${rotuloContrato}`;

    const existente = mapa.get(chave);
    if (existente) {
      existente.quantidade += 1;
      existente.mrrTotalCentavos += valorMensalCentavos;
    } else {
      mapa.set(chave, {
        rotuloContrato,
        valorMensalCentavos,
        quantidade: 1,
        mrrTotalCentavos: valorMensalCentavos,
      });
    }

    mrrGeralCentavos += valorMensalCentavos;
  }

  return Array.from(mapa.entries())
    .map(([chave, grupo]) => ({
      chave,
      rotuloContrato: grupo.rotuloContrato,
      valorMensalCentavos: grupo.valorMensalCentavos,
      quantidade: grupo.quantidade,
      mrrTotalCentavos: grupo.mrrTotalCentavos,
      percentualMrr:
        mrrGeralCentavos > 0 ? Math.round((grupo.mrrTotalCentavos / mrrGeralCentavos) * 100) : 0,
    }))
    .sort((a, b) => b.mrrTotalCentavos - a.mrrTotalCentavos);
}

