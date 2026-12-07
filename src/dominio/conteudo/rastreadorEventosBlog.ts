import type { ClusterEditorial } from "@/dominio/conteudo/artigosEditoriais";

export type PosicaoCtaBlog = "cabecalho" | "rodape_artigo" | "contextual";
export type TipoCtaBlog = "primario" | "secundario";

export interface ParametrosVisualizacaoArtigoBlog {
  readonly article_slug: string;
  readonly article_cluster: ClusterEditorial;
}

export interface ParametrosCliqueCtaBlog {
  readonly article_slug: string;
  readonly article_cluster: ClusterEditorial;
  readonly cta_position: PosicaoCtaBlog;
  readonly cta_type: TipoCtaBlog;
  readonly destination: string;
}

export interface ParametrosCliqueArtigoRelacionadoBlog {
  readonly article_slug: string;
  readonly article_cluster: ClusterEditorial;
  readonly destination: string;
  readonly cta_position: "contextual" | "continue_lendo";
}

export interface ParametrosCopiaExemploBlog {
  readonly article_slug: string;
  readonly example_id: string;
  readonly example_category: string;
}

export interface RastreadorEventosBlog {
  registrarVisualizacaoArtigo(parametros: ParametrosVisualizacaoArtigoBlog): void;
  registrarCliqueCta(parametros: ParametrosCliqueCtaBlog): void;
  registrarCliqueArtigoRelacionado(parametros: ParametrosCliqueArtigoRelacionadoBlog): void;
  registrarCopiaExemplo(parametros: ParametrosCopiaExemploBlog): void;
  salvarOrigemEditorialSessao(articleSlug: string): void;
  lerOrigemEditorialSessao(): string | null;
}

