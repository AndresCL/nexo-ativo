import type { ArtigoAjuda } from "../tiposAjuda";
import { ARTIGOS_ACERVOS } from "./artigosAcervos";
import { ARTIGOS_EXPERIENCIAS_AGENDA } from "./artigosExperienciasAgenda";
import { ARTIGOS_INICIO_APARENCIA } from "./artigosInicioAparencia";
import { ARTIGOS_OPERACAO_CONTA } from "./artigosOperacaoConta";
import { ARTIGOS_NOTIFICACOES } from "./artigosNotificacoes";

export const TODOS_ARTIGOS_AJUDA: readonly ArtigoAjuda[] = [
  ...ARTIGOS_INICIO_APARENCIA,
  ...ARTIGOS_ACERVOS,
  ...ARTIGOS_EXPERIENCIAS_AGENDA,
  ...ARTIGOS_NOTIFICACOES,
  ...ARTIGOS_OPERACAO_CONTA,
];

export function buscarArtigoAjudaPorId(id: string | null | undefined): ArtigoAjuda | undefined {
  if (!id) return undefined;
  return TODOS_ARTIGOS_AJUDA.find((artigo) => artigo.id === id);
}

