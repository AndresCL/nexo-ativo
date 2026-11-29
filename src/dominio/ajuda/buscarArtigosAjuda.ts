import type { ArtigoAjuda, IdentificadorCategoriaAjuda } from "./tiposAjuda";

export function normalizarTextoBuscaAjuda(texto: string): string {
  return texto
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .trim();
}

export function filtrarArtigosAjuda(
  artigos: readonly ArtigoAjuda[],
  termo: string,
  categoriaId: IdentificadorCategoriaAjuda | null,
): readonly ArtigoAjuda[] {
  const termoNormalizado = normalizarTextoBuscaAjuda(termo);
  const palavras = termoNormalizado.split(/\s+/).filter(Boolean);

  return artigos.filter((artigo) => {
    if (categoriaId && artigo.categoriaId !== categoriaId) {
      return false;
    }

    if (palavras.length === 0) {
      return true;
    }

    const textoPesquisavel = normalizarTextoBuscaAjuda(
      [
        artigo.titulo,
        artigo.resumo,
        ...artigo.palavrasChave,
        ...artigo.passos.map((passo) => `${passo.titulo} ${passo.detalhe}`),
      ].join(" "),
    );

    return palavras.every((palavra) => textoPesquisavel.includes(palavra));
  });
}

export function obterArtigosRecomendadosPorRota(
  artigos: readonly ArtigoAjuda[],
  caminhoAtual: string | null | undefined,
): readonly ArtigoAjuda[] {
  if (!caminhoAtual) {
    return artigos.filter((artigo) => artigo.destaqueInicioRapido);
  }

  const correspondentes = artigos.filter((artigo) =>
    artigo.rotasRelacionadas.some((rota) =>
      rota === "/painel"
        ? caminhoAtual === "/painel"
        : caminhoAtual.startsWith(rota),
    ),
  );

  return correspondentes.length > 0
    ? correspondentes
    : artigos.filter((artigo) => artigo.destaqueInicioRapido);
}

/**
 * Sanitiza um termo de busca antes de enviar ao analytics para evitar
 * vazamento acidental de dados pessoais (LGPD): e-mails, telefones/CPFs
 * ou textos muito longos retornam `null` e não são enviados.
 */
export function sanitizarTermoBuscaParaAnalytics(termoBruto: string): string | null {
  const limpo = termoBruto.trim().replace(/\s+/g, " ");
  if (limpo.length < 3 || limpo.length > 60) {
    return null;
  }

  const contemEmail = limpo.includes("@");
  const contemNumeroLongo = /\d{5,}/.test(limpo.replace(/[\s().-]/g, ""));
  if (contemEmail || contemNumeroLongo) {
    return null;
  }

  return limpo.toLowerCase();
}

