import { describe, expect, it } from "vitest";
import {
  buscarArtigoEditorialPorSlug,
  listarArtigosEditoriais,
} from "@/infraestrutura/conteudo/catalogoArtigos";

describe("catalogoArtigos — integridade editorial e artigo principal de WhatsApp", () => {
  it("mantém todos os artigos existentes válidos e com slugs únicos", () => {
    const artigos = listarArtigosEditoriais();
    const slugs = artigos.map((artigo) => artigo.slug);

    expect(artigos.length).toBeGreaterThan(0);
    expect(new Set(slugs).size).toBe(artigos.length);
  });

  it("preserva metadados obrigatórios e aplica os novos metadados em como-responder-quanto-custa-no-whatsapp", () => {
    const artigo = buscarArtigoEditorialPorSlug("como-responder-quanto-custa-no-whatsapp");

    expect(artigo).toBeDefined();
    expect(artigo?.slug).toBe("como-responder-quanto-custa-no-whatsapp");
    expect(artigo?.cluster).toBe("atendimento-whatsapp");
    expect(artigo?.publicadoEmIso).toBe("2026-11-26");
    expect(artigo?.atualizadoEmIso).toBe("2026-12-07");
    expect(artigo?.titulo).toBe(
      "Como responder “quanto custa?” no WhatsApp: 7 respostas prontas para clientes",
    );
    expect(artigo?.tituloSeo).toBe("Como responder “quanto custa?” no WhatsApp: 7 exemplos");
    expect(artigo?.descricaoSeo).toBe(
      "Veja 7 respostas prontas para clientes que perguntam preços no WhatsApp. Saiba como informar valores, pedir detalhes e conduzir a conversa comercial.",
    );
  });

  it("contém exatamente 7 exemplos principais com IDs únicos em todo o artigo", () => {
    const artigo = buscarArtigoEditorialPorSlug("como-responder-quanto-custa-no-whatsapp");
    const secaoPrincipal = artigo?.secoes[0];
    const todosExemplos =
      artigo?.secoes.flatMap((secao) => secao.exemplosMensagem ?? []) ?? [];
    const ids = todosExemplos.map((exemplo) => exemplo.id);

    expect(secaoPrincipal?.exemplosMensagem).toHaveLength(7);
    expect(new Set(ids).size).toBe(todosExemplos.length);
  });

  it("mantém links contextuais válidos e destinos corretos dos CTAs", () => {
    const artigos = listarArtigosEditoriais();
    const slugsDisponiveis = new Set(artigos.map((artigo) => artigo.slug));
    const artigo = buscarArtigoEditorialPorSlug("como-responder-quanto-custa-no-whatsapp");

    const linksContextuais =
      artigo?.secoes
        .map((secao) => secao.linkContextual?.slugDestino)
        .filter((slug): slug is string => Boolean(slug)) ?? [];

    expect(linksContextuais.length).toBeGreaterThanOrEqual(3);
    for (const slugDestino of linksContextuais) {
      expect(slugsDisponiveis.has(slugDestino)).toBe(true);
    }

    expect(artigo?.ctaHref).toBe("/#microfluxos");
    expect(artigo?.ctaSecundarioHref).toBe("/criar-conta");
  });
});

