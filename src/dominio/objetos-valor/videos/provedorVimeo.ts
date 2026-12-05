import type { MidiaVideoResolvida, OpcoesMidiaVideo, ProvedorVideo } from "./tipos";

const PADRAO_ID_VIMEO = /^\d{6,12}$/;
const PADRAO_HASH_VIMEO = /^[a-zA-Z0-9]{6,20}$/;

interface DadosVimeoExtraidos {
  readonly id: string;
  readonly hashPrivacidade?: string;
}

export function extrairDadosVideoVimeo(entrada: string): DadosVimeoExtraidos | null {
  const valor = entrada.trim();
  if (!valor) return null;

  try {
    const url = new URL(valor.startsWith("http") ? valor : `https://${valor}`);
    const host = url.hostname.replace(/^www\./, "").toLowerCase();
    const segmentos = url.pathname.split("/").filter(Boolean);

    if (host === "player.vimeo.com") {
      // Formato: player.vimeo.com/video/{id}?h={hash}
      if (segmentos[0] === "video" && segmentos[1] && PADRAO_ID_VIMEO.test(segmentos[1])) {
        const hashParam = url.searchParams.get("h");
        const hashPrivacidade = hashParam && PADRAO_HASH_VIMEO.test(hashParam) ? hashParam : undefined;
        return { id: segmentos[1], hashPrivacidade };
      }
      return null;
    }

    if (host === "vimeo.com") {
      // Formatos: vimeo.com/{id} ou vimeo.com/{id}/{hash} ou vimeo.com/channels/{nome}/{id}
      const idDireto = segmentos[0];
      if (idDireto && PADRAO_ID_VIMEO.test(idDireto)) {
        const possivelHash = segmentos[1];
        const hashParam = url.searchParams.get("h");
        const hashBruto = hashParam ?? possivelHash;
        const hashPrivacidade = hashBruto && PADRAO_HASH_VIMEO.test(hashBruto) ? hashBruto : undefined;
        return { id: idDireto, hashPrivacidade };
      }

      const ultimoSegmento = segmentos[segmentos.length - 1];
      if (ultimoSegmento && PADRAO_ID_VIMEO.test(ultimoSegmento)) {
        return { id: ultimoSegmento };
      }
    }
  } catch {
    return null;
  }

  return null;
}

export function construirUrlEmbedVimeo(
  entrada: string,
  opcoes?: OpcoesMidiaVideo,
): string | null {
  const dados = extrairDadosVideoVimeo(entrada);
  if (!dados) return null;

  const params = new URLSearchParams();
  if (dados.hashPrivacidade) {
    params.set("h", dados.hashPrivacidade);
  }
  if (opcoes?.autoplay) {
    params.set("autoplay", "1");
    params.set("muted", "1");
  }

  const query = params.toString();
  return `https://player.vimeo.com/video/${dados.id}${query ? `?${query}` : ""}`;
}

export const provedorVimeo: ProvedorVideo = {
  nome: "vimeo",
  suporta(entrada: string): boolean {
    return extrairDadosVideoVimeo(entrada) !== null;
  },
  extrairIdentificador(entrada: string): string | null {
    return extrairDadosVideoVimeo(entrada)?.id ?? null;
  },
  resolverMidia(entrada: string, opcoes?: OpcoesMidiaVideo): MidiaVideoResolvida | null {
    const urlEmbed = construirUrlEmbedVimeo(entrada, opcoes);
    if (!urlEmbed) return null;

    return {
      tipo: "iframe",
      provedor: "vimeo",
      urlEmbed,
      urlThumbnail: null,
    };
  },
};

