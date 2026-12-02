/** Valores persistidos: manter compatibilidade com itens já publicados. */
export const DISPONIBILIDADES_ITEM_CATALOGO = [
  "disponivel",
  "sob_encomenda",
  "edicao_limitada",
  "em_breve",
  "lista_espera",
  "esgotado",
] as const;

export type DisponibilidadeItemCatalogo =
  (typeof DISPONIBILIDADES_ITEM_CATALOGO)[number];

export interface DescritorDisponibilidadeCatalogo {
  readonly rotuloProduto: string;
  readonly rotuloServico: string;
  readonly estiloBadge: string;
}

export const DESCRITORES_DISPONIBILIDADE_CATALOGO: Record<
  DisponibilidadeItemCatalogo,
  DescritorDisponibilidadeCatalogo
> = {
  disponivel: {
    rotuloProduto: "Disponível",
    rotuloServico: "Agenda aberta",
    estiloBadge: "border-emerald-200 bg-emerald-50 text-emerald-800",
  },
  sob_encomenda: {
    rotuloProduto: "Sob encomenda",
    rotuloServico: "Sob consulta",
    estiloBadge: "border-sky-200 bg-sky-50 text-sky-800",
  },
  edicao_limitada: {
    rotuloProduto: "Últimas unidades",
    rotuloServico: "Vagas limitadas",
    estiloBadge: "border-amber-200 bg-amber-50 text-amber-800",
  },
  em_breve: {
    rotuloProduto: "Em breve",
    rotuloServico: "Em breve",
    estiloBadge: "border-indigo-200 bg-indigo-50 text-indigo-800",
  },
  lista_espera: {
    rotuloProduto: "Lista de espera",
    rotuloServico: "Lista de espera",
    estiloBadge: "border-orange-200 bg-orange-50 text-orange-800",
  },
  esgotado: {
    rotuloProduto: "Esgotado",
    rotuloServico: "Agenda fechada",
    estiloBadge: "border-violet-200 bg-violet-50 text-violet-800",
  },
};

export function obterRotuloDisponibilidade(
  valor: DisponibilidadeItemCatalogo,
  tipo: "produtos" | "servicos",
): string {
  const descritor = DESCRITORES_DISPONIBILIDADE_CATALOGO[valor];
  return tipo === "produtos" ? descritor.rotuloProduto : descritor.rotuloServico;
}

