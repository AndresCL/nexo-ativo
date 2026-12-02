export type TipoItemAcervoDesempenho = "produtos" | "servicos";

export interface MetricasDiaAcervo {
  readonly visualizacoes: number;
  readonly visualizacoesUnicas: number;
  readonly curtidas: number;
  readonly compartilhamentos: number;
}

export interface ItemDesempenhoAcervo {
  readonly id: string;
  readonly tipo: TipoItemAcervoDesempenho;
  readonly nome: string;
  readonly categoria: string;
  readonly ativo: boolean;
  readonly visualizacoes: number;
  readonly visualizacoesUnicas: number;
  readonly curtidas: number;
  readonly compartilhamentos: number;
  readonly porDia?: Readonly<Record<string, MetricasDiaAcervo>>;
}

export interface PontoDiarioAcervo {
  readonly dataIso: string;
  readonly tipo: TipoItemAcervoDesempenho;
  readonly visualizacoes: number;
  readonly curtidas: number;
  readonly compartilhamentos: number;
}

export interface PontoDiarioAcervoConsolidado {
  readonly dataIso: string;
  readonly visualizacoes: number;
  readonly curtidas: number;
  readonly compartilhamentos: number;
}

export interface ResultadoConsolidacaoAcervo {
  readonly itens: readonly ItemDesempenhoAcervo[];
  readonly historicoDiario: readonly PontoDiarioAcervo[];
}

interface DocBrutoItem {
  readonly id: string;
  readonly dados: Record<string, unknown>;
}

function extrairMapaPorDia(
  dados: Record<string, unknown>,
): Record<string, MetricasDiaAcervo> {
  const resultado: Record<string, MetricasDiaAcervo> = {};

  const bruto = dados.porDia as Record<string, Record<string, unknown>> | undefined;
  if (!bruto || typeof bruto !== "object") return resultado;

  for (const [dataIso, valores] of Object.entries(bruto)) {
    if (!valores || typeof valores !== "object") continue;
    resultado[dataIso] = {
      visualizacoes: Math.max(0, Number(valores.visualizacoes ?? 0)),
      visualizacoesUnicas: Math.max(0, Number(valores.visualizacoesUnicas ?? 0)),
      curtidas: Math.max(0, Number(valores.curtidas ?? 0)),
      compartilhamentos: Math.max(0, Number(valores.envios ?? 0)),
    };
  }

  return resultado;
}

export function consolidarDesempenhoAcervo(entrada: {
  readonly produtos: readonly DocBrutoItem[];
  readonly servicos: readonly DocBrutoItem[];
  readonly engajamentos: readonly DocBrutoItem[];
}): ResultadoConsolidacaoAcervo {
  const engajamentoPorChave = new Map<
    string,
    {
      visualizacoes: number;
      visualizacoesUnicas: number;
      curtidas: number;
      compartilhamentos: number;
      porDia: Record<string, MetricasDiaAcervo>;
    }
  >();
  const diarioPorChave = new Map<string, PontoDiarioAcervo>();

  for (const doc of entrada.engajamentos) {
    const dados = doc.dados;
    const porDia = extrairMapaPorDia(dados);
    engajamentoPorChave.set(doc.id, {
      visualizacoes: Math.max(0, Number(dados.visualizacoes ?? 0)),
      visualizacoesUnicas: Math.max(0, Number(dados.visualizacoesUnicas ?? 0)),
      curtidas: Math.max(0, Number(dados.curtidas ?? 0)),
      compartilhamentos: Math.max(0, Number(dados.envios ?? 0)),
      porDia,
    });

    const tipo: TipoItemAcervoDesempenho | null = doc.id.startsWith("produtos_")
      ? "produtos"
      : doc.id.startsWith("servicos_")
        ? "servicos"
        : null;
    if (!tipo) continue;

    for (const [dataIso, metricas] of Object.entries(porDia)) {
      const chave = `${dataIso}_${tipo}`;
      const atual = diarioPorChave.get(chave);
      diarioPorChave.set(chave, {
        dataIso,
        tipo,
        visualizacoes: (atual?.visualizacoes ?? 0) + metricas.visualizacoes,
        curtidas: (atual?.curtidas ?? 0) + metricas.curtidas,
        compartilhamentos: (atual?.compartilhamentos ?? 0) + metricas.compartilhamentos,
      });
    }
  }

  const montarItem = (tipo: TipoItemAcervoDesempenho, doc: DocBrutoItem): ItemDesempenhoAcervo => {
    const eng = engajamentoPorChave.get(`${tipo}_${doc.id}`);
    return {
      id: doc.id,
      tipo,
      nome: typeof doc.dados.nome === "string" ? doc.dados.nome : doc.id,
      categoria: typeof doc.dados.categoria === "string" ? doc.dados.categoria : "",
      ativo: doc.dados.ativo !== false,
      visualizacoes: eng?.visualizacoes ?? 0,
      visualizacoesUnicas: eng?.visualizacoesUnicas ?? 0,
      curtidas: eng?.curtidas ?? 0,
      compartilhamentos: eng?.compartilhamentos ?? 0,
      ...(eng?.porDia && Object.keys(eng.porDia).length > 0 ? { porDia: eng.porDia } : {}),
    };
  };

  const itens = [
    ...entrada.produtos.map((doc) => montarItem("produtos", doc)),
    ...entrada.servicos.map((doc) => montarItem("servicos", doc)),
  ].sort(
    (a, b) =>
      b.visualizacoes - a.visualizacoes ||
      b.curtidas - a.curtidas ||
      b.compartilhamentos - a.compartilhamentos ||
      a.nome.localeCompare(b.nome, "pt-BR"),
  );

  const historicoDiario = Array.from(diarioPorChave.values()).sort((a, b) =>
    a.dataIso.localeCompare(b.dataIso),
  );

  return { itens, historicoDiario };
}

export function filtrarItensAcervoPorPeriodo(
  itens: readonly ItemDesempenhoAcervo[],
  mesSelecionado: string,
): readonly ItemDesempenhoAcervo[] {
  if (mesSelecionado === "todos") return itens;

  return itens.map((item) => {
    let visualizacoes = 0;
    let visualizacoesUnicas = 0;
    let curtidas = 0;
    let compartilhamentos = 0;

    if (item.porDia) {
      for (const [dataIso, m] of Object.entries(item.porDia)) {
        if (!dataIso.startsWith(mesSelecionado)) continue;
        visualizacoes += m.visualizacoes;
        visualizacoesUnicas += m.visualizacoesUnicas;
        curtidas += m.curtidas;
        compartilhamentos += m.compartilhamentos;
      }
    }

    return {
      ...item,
      visualizacoes,
      visualizacoesUnicas,
      curtidas,
      compartilhamentos,
    };
  });
}

export function agruparHistoricoDiarioAcervo(
  historico: readonly PontoDiarioAcervo[],
  filtroTipo: "todos" | TipoItemAcervoDesempenho,
  mesSelecionado: string,
): readonly PontoDiarioAcervoConsolidado[] {
  const porData = new Map<string, PontoDiarioAcervoConsolidado>();

  for (const ponto of historico) {
    if (filtroTipo !== "todos" && ponto.tipo !== filtroTipo) continue;
    if (mesSelecionado !== "todos" && !ponto.dataIso.startsWith(mesSelecionado)) continue;

    const atual = porData.get(ponto.dataIso);
    porData.set(ponto.dataIso, {
      dataIso: ponto.dataIso,
      visualizacoes: (atual?.visualizacoes ?? 0) + ponto.visualizacoes,
      curtidas: (atual?.curtidas ?? 0) + ponto.curtidas,
      compartilhamentos: (atual?.compartilhamentos ?? 0) + ponto.compartilhamentos,
    });
  }

  return Array.from(porData.values()).sort((a, b) => a.dataIso.localeCompare(b.dataIso));
}

