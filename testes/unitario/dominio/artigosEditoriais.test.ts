import { describe, expect, it } from "vitest";
import {
  CLUSTERS_EDITORIAIS,
  construirEntradasSitemapArtigos,
  construirJsonLdArtigo,
  resolverArtigosRelacionados,
  serializarJsonLdArtigoSeguro,
} from "@/dominio/conteudo/artigosEditoriais";
import {
  buscarArtigoEditorialPorSlug,
  CATALOGO_ARTIGOS_EDITORIAIS,
} from "@/infraestrutura/conteudo/catalogoArtigos";

const SLUGS_ORIGINAIS_PRESERVADOS = [
  "como-qualificar-clientes-antes-do-whatsapp",
  "perguntas-antes-de-enviar-orcamento",
  "pedidos-de-orcamento-estruturados-link-da-bio",
  "cartao-de-visita-digital-qr-code-equipes",
  "apresentar-servicos-portfolio-videos-um-link-celular",
  "o-que-colocar-no-link-comercial-empresas-de-servico",
  "por-que-cliques-no-link-da-bio-nao-viram-orcamentos",
  "como-responder-quanto-custa-no-whatsapp",
] as const;

const DESTINOS_CTA_VALIDOS = new Set(["/criar-conta", "/#microfluxos", "/#planos"]);

describe("artigosEditoriais", () => {
  it("preserva os 2 clusters oficiais e os 8 artigos originais junto aos 3 novos", () => {
    expect(CLUSTERS_EDITORIAIS.map((c) => c.codigo)).toEqual([
      "atendimento-whatsapp",
      "presenca-comercial",
    ]);

    const slugs = new Set(CATALOGO_ARTIGOS_EDITORIAIS.map((artigo) => artigo.slug));
    expect(slugs.size).toBe(CATALOGO_ARTIGOS_EDITORIAIS.length);
    expect(CATALOGO_ARTIGOS_EDITORIAIS).toHaveLength(11);

    for (const slugOriginal of SLUGS_ORIGINAIS_PRESERVADOS) {
      expect(slugs.has(slugOriginal)).toBe(true);
    }
  });

  it("valida metadados, consistência de datas, links contextuais, relacionados e destinos de CTA", () => {
    const slugs = new Set(CATALOGO_ARTIGOS_EDITORIAIS.map((artigo) => artigo.slug));

    for (const artigo of CATALOGO_ARTIGOS_EDITORIAIS) {
      const publicadoEm = new Date(artigo.publicadoEmIso).getTime();
      const atualizadoEm = new Date(artigo.atualizadoEmIso).getTime();

      expect(Number.isNaN(publicadoEm)).toBe(false);
      expect(Number.isNaN(atualizadoEm)).toBe(false);
      expect(atualizadoEm).toBeGreaterThanOrEqual(publicadoEm);

      expect(artigo.titulo.trim().length).toBeGreaterThan(10);
      expect(artigo.descricaoSeo.trim().length).toBeGreaterThan(30);
      expect(artigo.secoes.length).toBeGreaterThan(0);

      if (artigo.imagemCapa) {
        expect(
          artigo.imagemCapa.url.startsWith("/blog/") ||
            artigo.imagemCapa.url.startsWith("/marketing/"),
        ).toBe(true);
        expect(artigo.imagemCapa.alt.trim().length).toBeGreaterThan(10);
      }

      expect(DESTINOS_CTA_VALIDOS.has(artigo.ctaHref)).toBe(true);
      if (artigo.ctaSecundarioHref) {
        expect(DESTINOS_CTA_VALIDOS.has(artigo.ctaSecundarioHref)).toBe(true);
      }

      for (const slugRelacionado of artigo.slugsRelacionados) {
        expect(slugRelacionado).not.toBe(artigo.slug);
        expect(slugs.has(slugRelacionado)).toBe(true);
      }

      for (const secao of artigo.secoes) {
        if (secao.linkContextual) {
          expect(secao.linkContextual.slugDestino).not.toBe(artigo.slug);
          expect(slugs.has(secao.linkContextual.slugDestino)).toBe(true);
          expect(secao.linkContextual.rotulo.trim().length).toBeGreaterThan(5);
        }

        if (secao.funilVisual) {
          expect(secao.funilVisual.notaHipotetica.trim().length).toBeGreaterThan(10);
          expect(secao.funilVisual.etapas.length).toBeGreaterThanOrEqual(2);
          for (let i = 0; i < secao.funilVisual.etapas.length; i++) {
            const etapa = secao.funilVisual.etapas[i];
            expect(etapa.quantidade).toBeGreaterThan(0);
            if (i > 0) {
              expect(etapa.quantidade).toBeLessThanOrEqual(
                secao.funilVisual.etapas[i - 1].quantidade,
              );
            }
          }
        }
      }
    }
  });

  it("resolve artigos relacionados sem autorreferência, sem duplicatas e respeitando o limite", () => {
    const artigo = buscarArtigoEditorialPorSlug("como-qualificar-clientes-antes-do-whatsapp");
    expect(artigo).toBeDefined();

    const relacionados = resolverArtigosRelacionados(artigo!, CATALOGO_ARTIGOS_EDITORIAIS, 3);
    expect(relacionados).toHaveLength(3);
    expect(relacionados.some((item) => item.slug === artigo!.slug)).toBe(false);
    expect(new Set(relacionados.map((item) => item.slug)).size).toBe(3);
  });

  it("gera entradas de sitemap para /blog e todos os artigos com a data real mais recente", () => {
    const entradas = construirEntradasSitemapArtigos(CATALOGO_ARTIGOS_EDITORIAIS);

    expect(entradas[0]?.caminho).toBe("/blog");
    expect(entradas[0]?.atualizadoEmIso).toBe("2026-12-07");
    expect(entradas).toHaveLength(CATALOGO_ARTIGOS_EDITORIAIS.length + 1);
  });

  it("constrói JSON-LD com Article e BreadcrumbList, omite image sem capa e escapa caractere <", () => {
    const artigoComCapa = CATALOGO_ARTIGOS_EDITORIAIS[0];
    const jsonLd = construirJsonLdArtigo(artigoComCapa, "https://nexoativo.com.br/");
    const grafo = jsonLd["@graph"] as Array<Record<string, unknown>>;

    expect(grafo).toHaveLength(2);
    expect(grafo[0]?.["@type"]).toBe("Article");
    expect(grafo[0]?.dateModified).toBe(artigoComCapa.atualizadoEmIso);
    expect(grafo[0]?.image).toBeDefined();
    expect(grafo[1]?.["@type"]).toBe("BreadcrumbList");

    const artigoSemCapa = buscarArtigoEditorialPorSlug("como-calcular-taxa-conversao-link-da-bio");
    expect(artigoSemCapa).toBeDefined();
    const jsonLdSemCapa = construirJsonLdArtigo(artigoSemCapa!, "https://nexoativo.com.br/");
    const grafoSemCapa = jsonLdSemCapa["@graph"] as Array<Record<string, unknown>>;
    expect(grafoSemCapa[0]?.image).toBeUndefined();

    const serializado = serializarJsonLdArtigoSeguro(
      { ...artigoComCapa, titulo: "Teste <script>" },
      "https://nexoativo.com.br",
    );
    expect(serializado).not.toContain("<script>");
    expect(serializado).toContain("\\u003cscript>");
  });
});
