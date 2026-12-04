/** Valores persistidos: manter compatibilidade com as configurações já publicadas. */
export const MODOS_EXIBICAO_ITENS_VITRINE = [
  "modal_gaveta",
  "carrossel",
  "grade_2_colunas",
  "imersivo_tela_cheia",
] as const;

export type ModoExibicaoItensVitrine = (typeof MODOS_EXIBICAO_ITENS_VITRINE)[number];

/** Modos que renderizam os itens diretamente inline na Home (carrossel ou grade). */
export type ModoLayoutAcervo = Extract<
  ModoExibicaoItensVitrine,
  "carrossel" | "grade_2_colunas"
>;

export const MODO_EXIBICAO_COLECAO_PADRAO: ModoExibicaoItensVitrine = "modal_gaveta";

export function ehModoLayoutInlineAcervo(
  modo?: ModoExibicaoItensVitrine | null,
): modo is ModoLayoutAcervo {
  return modo === "carrossel" || modo === "grade_2_colunas";
}

export function ehModoImersivoTelaCheia(
  modo?: ModoExibicaoItensVitrine | null,
): modo is "imersivo_tela_cheia" {
  return modo === "imersivo_tela_cheia";
}
