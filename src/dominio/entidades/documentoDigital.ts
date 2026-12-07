import { ErroValidacaoDominio } from "../erros/errosDominio";

export const LIMITE_MAXIMO_DOCUMENTOS_ORGANIZACAO = 8;
export const LIMITE_MAXIMO_PAGINAS_DOCUMENTO = 20;
export const TAMANHO_MAXIMO_PDF_DOCUMENTO_BYTES = 50 * 1024 * 1024; // 50 MB

export interface PaginaDocumento {
  readonly url: string;
  readonly largura: number;
  readonly altura: number;
  readonly ordem: number;
  readonly caminhoStorageOpcional?: string;
}

export interface DocumentoOrganizacao {
  readonly id: string;
  readonly organizacaoId: string;
  readonly slug: string;
  readonly titulo: string;
  readonly subtituloOpcional?: string;
  readonly urlPdfOriginal?: string;
  readonly caminhoPdfStorageOpcional?: string;
  readonly paginas: readonly PaginaDocumento[];
  readonly ordemExibicao: number;
  readonly ativo: boolean;
  readonly atualizadoEmIso: string;
}

/**
 * Gera um slug limpo e URL-safe a partir do título do documento
 * (ex.: "Catálogo de Produtos" -> "catalogo-de-produtos").
 */
export function gerarSlugDocumento(titulo: string, fallback = "documento"): string {
  const normalizado = titulo
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 48);

  return normalizado || fallback;
}

/**
 * Garante slug único entre os documentos da mesma organização, acrescentando sufixo numérico se necessário.
 */
export function garantirSlugDocumentoUnico(
  slugBase: string,
  documentosExistentes: readonly Pick<DocumentoOrganizacao, "id" | "slug">[],
  idEmEdicao?: string,
): string {
  const usados = new Set(
    documentosExistentes
      .filter((item) => item.id !== idEmEdicao)
      .map((item) => item.slug.toLowerCase()),
  );

  if (!usados.has(slugBase)) {
    return slugBase;
  }

  for (let sufixo = 2; sufixo <= 99; sufixo++) {
    const candidato = `${slugBase}-${sufixo}`;
    if (!usados.has(candidato)) {
      return candidato;
    }
  }

  return `${slugBase}-${Date.now()}`;
}

export function ordenarPaginasDocumento(
  paginas: readonly PaginaDocumento[],
): readonly PaginaDocumento[] {
  return paginas
    .slice()
    .sort((a, b) => a.ordem - b.ordem)
    .map((pagina, indice) => ({ ...pagina, ordem: indice }));
}

export function ordenarDocumentosAtivos(
  documentos: readonly DocumentoOrganizacao[],
): readonly DocumentoOrganizacao[] {
  return documentos
    .filter((item) => item.ativo && item.paginas.length > 0)
    .slice()
    .sort((a, b) => a.ordemExibicao - b.ordemExibicao || a.id.localeCompare(b.id))
    .map((item) => ({
      ...item,
      paginas: ordenarPaginasDocumento(item.paginas),
    }));
}

export function resolverDocumentoInicial(
  documentosAtivos: readonly DocumentoOrganizacao[],
  slugPreferido?: string | null,
): DocumentoOrganizacao | null {
  if (documentosAtivos.length === 0) return null;
  if (slugPreferido?.trim()) {
    const alvo = slugPreferido.trim().toLowerCase();
    const encontrado = documentosAtivos.find((item) => item.slug.toLowerCase() === alvo);
    if (encontrado) return encontrado;
  }
  return documentosAtivos[0] ?? null;
}

export function validarLimiteDocumentosOrganizacao(
  documentosExistentes: readonly Pick<DocumentoOrganizacao, "id">[],
  idEmEdicao?: string,
): void {
  const outros = documentosExistentes.filter((item) => item.id !== idEmEdicao).length;
  if (outros + 1 > LIMITE_MAXIMO_DOCUMENTOS_ORGANIZACAO) {
    throw new ErroValidacaoDominio(
      `É possível cadastrar no máximo ${LIMITE_MAXIMO_DOCUMENTOS_ORGANIZACAO} documentos por organização.`,
      "LIMITE_DOCUMENTOS_EXCEDIDO",
    );
  }
}

export function validarArquivoPdfDocumento(arquivo: Pick<File, "type" | "size" | "name">): void {
  const ehPdf =
    arquivo.type.toLowerCase() === "application/pdf" ||
    arquivo.name.toLowerCase().endsWith(".pdf");

  if (!ehPdf) {
    throw new ErroValidacaoDominio(
      "Envie um arquivo PDF válido.",
      "TIPO_ARQUIVO_DOCUMENTO_INVALIDO",
    );
  }

  if (arquivo.size > TAMANHO_MAXIMO_PDF_DOCUMENTO_BYTES) {
    throw new ErroValidacaoDominio(
      "O PDF excede o limite de 50 MB. Comprima o arquivo antes de enviar.",
      "TAMANHO_PDF_DOCUMENTO_EXCEDIDO",
    );
  }
}

