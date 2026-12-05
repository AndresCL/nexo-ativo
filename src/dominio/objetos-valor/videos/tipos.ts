export type ModoExibicaoVideos = "carrossel" | "fila";
export type OrientacaoVideo = "landscape" | "portrait";

export interface VideoItem {
  readonly id: string;
  readonly url: string;
  readonly titulo?: string;
  readonly orientacao?: OrientacaoVideo;
}

export interface OpcoesMidiaVideo {
  readonly autoplay?: boolean;
}

export type MidiaVideoResolvida =
  | {
      readonly tipo: "iframe";
      readonly provedor: string;
      readonly urlEmbed: string;
      readonly urlThumbnail: string | null;
    }
  | {
      readonly tipo: "video_direto";
      readonly provedor: string;
      readonly urlArquivo: string;
      readonly urlThumbnail: string | null;
    };

export interface ProvedorVideo {
  readonly nome: string;
  suporta(entrada: string): boolean;
  extrairIdentificador(entrada: string): string | null;
  resolverMidia(entrada: string, opcoes?: OpcoesMidiaVideo): MidiaVideoResolvida | null;
}

