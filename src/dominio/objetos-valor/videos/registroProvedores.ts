import { provedorVimeo } from "./provedorVimeo";
import { provedorYoutube } from "./provedorYoutube";
import type { MidiaVideoResolvida, OpcoesMidiaVideo, ProvedorVideo } from "./tipos";

const PROVEDORES_VIDEO: readonly ProvedorVideo[] = [
  provedorYoutube,
  provedorVimeo,
];

export function obterProvedorVideo(entrada: string): ProvedorVideo | null {
  return PROVEDORES_VIDEO.find((provedor) => provedor.suporta(entrada)) ?? null;
}

export function extrairIdentificadorVideo(entrada: string): string | null {
  const provedor = obterProvedorVideo(entrada);
  return provedor ? provedor.extrairIdentificador(entrada) : null;
}

export function resolverMidiaVideo(
  entrada: string,
  opcoes?: OpcoesMidiaVideo,
): MidiaVideoResolvida | null {
  const provedor = obterProvedorVideo(entrada);
  return provedor ? provedor.resolverMidia(entrada, opcoes) : null;
}

