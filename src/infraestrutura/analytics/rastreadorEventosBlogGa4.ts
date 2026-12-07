import type {
  ParametrosCliqueArtigoRelacionadoBlog,
  ParametrosCliqueCtaBlog,
  ParametrosCopiaExemploBlog,
  ParametrosVisualizacaoArtigoBlog,
  RastreadorEventosBlog,
} from "@/dominio/conteudo/rastreadorEventosBlog";

const CHAVE_ORIGEM_EDITORIAL_SESSAO = "nexo_origem_editorial_slug";

function dispararEventoGa4(
  nomeEvento: string,
  parametros: Record<string, string | number | boolean>,
): void {
  if (typeof window === "undefined" || typeof window.gtag !== "function") {
    return;
  }
  window.gtag("event", nomeEvento, parametros);
}

export const rastreadorEventosBlogGa4: RastreadorEventosBlog = {
  registrarVisualizacaoArtigo(parametros: ParametrosVisualizacaoArtigoBlog) {
    dispararEventoGa4("blog_article_view", {
      article_slug: parametros.article_slug,
      article_cluster: parametros.article_cluster,
    });
  },

  registrarCliqueCta(parametros: ParametrosCliqueCtaBlog) {
    if (
      parametros.destination === "/criar-conta" ||
      parametros.destination.startsWith("/#")
    ) {
      this.salvarOrigemEditorialSessao(parametros.article_slug);
    }

    dispararEventoGa4("blog_cta_click", {
      article_slug: parametros.article_slug,
      article_cluster: parametros.article_cluster,
      cta_position: parametros.cta_position,
      cta_type: parametros.cta_type,
      destination: parametros.destination,
      origin_article_slug: parametros.article_slug,
    });
  },

  registrarCliqueArtigoRelacionado(parametros: ParametrosCliqueArtigoRelacionadoBlog) {
    dispararEventoGa4("blog_related_article_click", {
      article_slug: parametros.article_slug,
      article_cluster: parametros.article_cluster,
      cta_position: parametros.cta_position,
      destination: parametros.destination,
    });
  },

  registrarCopiaExemplo(parametros: ParametrosCopiaExemploBlog) {
    dispararEventoGa4("blog_example_copy", {
      article_slug: parametros.article_slug,
      example_id: parametros.example_id,
      example_category: parametros.example_category,
    });
  },

  salvarOrigemEditorialSessao(articleSlug: string) {
    if (typeof window === "undefined") {
      return;
    }
    try {
      window.sessionStorage.setItem(CHAVE_ORIGEM_EDITORIAL_SESSAO, articleSlug);
    } catch {
      // Ignora falhas de acesso ao sessionStorage em modos restritos do navegador.
    }
  },

  lerOrigemEditorialSessao(): string | null {
    if (typeof window === "undefined") {
      return null;
    }
    try {
      return window.sessionStorage.getItem(CHAVE_ORIGEM_EDITORIAL_SESSAO);
    } catch {
      return null;
    }
  },
};

