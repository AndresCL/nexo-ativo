import type { MidiaVideoResolvida, OpcoesMidiaVideo, ProvedorVideo } from "./tipos";

const PADRAO_ID_YOUTUBE = /^[a-zA-Z0-9_-]{11}$/;
const HOSTS_YOUTUBE = new Set(["youtube.com", "m.youtube.com", "youtube-nocookie.com"]);
const PREFIXOS_CAMINHO_YOUTUBE = new Set(["embed", "shorts", "live", "v"]);

export function extrairIdVideoYoutube(entrada: string): string | null {
  const valor = entrada.trim();
  if (!valor) return null;

  if (PADRAO_ID_YOUTUBE.test(valor)) {
    return valor;
  }

  try {
    const url = new URL(valor.startsWith("http") ? valor : `https://${valor}`);
    const host = url.hostname.replace(/^www\./, "").toLowerCase();

    if (host === "youtu.be") {
      const id = url.pathname.split("/").filter(Boolean)[0] ?? "";
      return PADRAO_ID_YOUTUBE.test(id) ? id : null;
    }

    if (HOSTS_YOUTUBE.has(host)) {
      const paramV = url.searchParams.get("v");
      if (paramV && PADRAO_ID_YOUTUBE.test(paramV)) {
        return paramV;
      }

      const segmentos = url.pathname.split("/").filter(Boolean);
      const prefixo = segmentos[0];
      const id = segmentos[1];
      if (prefixo && id && PREFIXOS_CAMINHO_YOUTUBE.has(prefixo)) {
        return PADRAO_ID_YOUTUBE.test(id) ? id : null;
      }
    }
  } catch {
    return null;
  }

  return null;
}

export function construirUrlEmbedYoutube(
  urlOuId: string,
  opcoes?: OpcoesMidiaVideo,
): string | null {
  const id = extrairIdVideoYoutube(urlOuId);
  if (!id) return null;

  const params = new URLSearchParams({
    rel: "0",
    modestbranding: "1",
    iv_load_policy: "3",
    playsinline: "1",
  });

  if (opcoes?.autoplay) {
    params.set("autoplay", "1");
    params.set("mute", "1");
  }

  return `https://www.youtube-nocookie.com/embed/${id}?${params.toString()}`;
}

export function construirUrlThumbnailYoutube(urlOuId: string): string | null {
  const id = extrairIdVideoYoutube(urlOuId);
  if (!id) return null;
  return `https://i.ytimg.com/vi/${id}/hqdefault.jpg`;
}

export const provedorYoutube: ProvedorVideo = {
  nome: "youtube",
  suporta(entrada: string): boolean {
    return extrairIdVideoYoutube(entrada) !== null;
  },
  extrairIdentificador(entrada: string): string | null {
    return extrairIdVideoYoutube(entrada);
  },
  resolverMidia(entrada: string, opcoes?: OpcoesMidiaVideo): MidiaVideoResolvida | null {
    const urlEmbed = construirUrlEmbedYoutube(entrada, opcoes);
    if (!urlEmbed) return null;

    return {
      tipo: "iframe",
      provedor: "youtube",
      urlEmbed,
      urlThumbnail: construirUrlThumbnailYoutube(entrada),
    };
  },
};

