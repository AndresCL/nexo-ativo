"use client";

import { collection, deleteDoc, doc, getDocs, setDoc } from "firebase/firestore";
import { deleteObject, getDownloadURL, ref, uploadBytes } from "firebase/storage";
import {
  ordenarPaginasDocumento,
  type DocumentoOrganizacao,
  type PaginaDocumento,
} from "@/dominio/entidades/documentoDigital";
import { removerCamposIndefinidosParaFirestore } from "@/dominio/entidades/rascunhoConfiguracaoPagina";
import { ErroValidacaoDominio } from "@/dominio/erros/errosDominio";
import { obterServicosClienteFirebase } from "@/infraestrutura/firebase/clienteFirebase";
import { traduzirErroAutenticacaoFirebase } from "@/infraestrutura/firebase/tradutorErrosFirebaseAuth";
import { esquemaDocumentoOrganizacao } from "@/validacoes/esquemasDocumentoDigital";

export interface ResultadoUploadArquivoDocumento {
  readonly url: string;
  readonly caminhoStorage: string;
}

function gerarNomeSeguroStorage(prefixo: string, extensao: string): string {
  const sufixo = `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
  return `${prefixo}-${sufixo}.${extensao}`;
}

export async function listarDocumentosOrganizacaoCliente(
  organizacaoId: string,
): Promise<readonly DocumentoOrganizacao[]> {
  try {
    const { bancoDados } = obterServicosClienteFirebase();
    const snap = await getDocs(collection(bancoDados, "organizacoes", organizacaoId, "cardapios"));
    const itens: DocumentoOrganizacao[] = [];
    for (const documento of snap.docs) {
      const validacao = esquemaDocumentoOrganizacao.safeParse(documento.data());
      if (validacao.success) {
        itens.push({
          ...validacao.data,
          paginas: ordenarPaginasDocumento(validacao.data.paginas),
        });
      }
    }
    return itens.sort((a, b) => a.ordemExibicao - b.ordemExibicao || a.id.localeCompare(b.id));
  } catch (erro) {
    throw traduzirErroAutenticacaoFirebase(erro);
  }
}

export async function enviarPaginaDocumentoStorage(
  organizacaoId: string,
  documentoId: string,
  arquivoImagem: File,
  indicePagina: number,
): Promise<ResultadoUploadArquivoDocumento> {
  try {
    const { armazenamento } = obterServicosClienteFirebase();
    const extensao =
      arquivoImagem.type === "image/png" ? "png" : arquivoImagem.type === "image/jpeg" ? "jpg" : "webp";
    const nomeArquivo = gerarNomeSeguroStorage(`pagina-${indicePagina + 1}`, extensao);
    const caminhoStorage = `organizacoes/${organizacaoId}/cardapios/${documentoId}/${nomeArquivo}`;
    const referencia = ref(armazenamento, caminhoStorage);

    await uploadBytes(referencia, arquivoImagem, {
      contentType: arquivoImagem.type || "image/webp",
      cacheControl: "public, max-age=31536000, immutable",
    });

    const url = await getDownloadURL(referencia);
    return { url, caminhoStorage };
  } catch (erro) {
    throw traduzirErroAutenticacaoFirebase(erro);
  }
}

export async function enviarPdfOriginalDocumentoStorage(
  organizacaoId: string,
  documentoId: string,
  arquivoPdf: File,
): Promise<ResultadoUploadArquivoDocumento> {
  try {
    const { armazenamento } = obterServicosClienteFirebase();
    const nomeArquivo = gerarNomeSeguroStorage("documento-original", "pdf");
    const caminhoStorage = `organizacoes/${organizacaoId}/cardapios/${documentoId}/${nomeArquivo}`;
    const referencia = ref(armazenamento, caminhoStorage);

    await uploadBytes(referencia, arquivoPdf, {
      contentType: "application/pdf",
      cacheControl: "public, max-age=86400",
    });

    const url = await getDownloadURL(referencia);
    return { url, caminhoStorage };
  } catch (erro) {
    throw traduzirErroAutenticacaoFirebase(erro);
  }
}

export async function removerArquivosDocumentoStorage(
  caminhosStorage: readonly (string | undefined)[],
): Promise<void> {
  const caminhosValidos = caminhosStorage.filter(
    (caminho): caminho is string => Boolean(caminho && caminho.trim().length > 0),
  );
  if (caminhosValidos.length === 0) return;

  const { armazenamento } = obterServicosClienteFirebase();
  await Promise.allSettled(
    caminhosValidos.map((caminho) => deleteObject(ref(armazenamento, caminho))),
  );
}

export async function salvarDocumentoOrganizacaoCliente(
  documento: DocumentoOrganizacao,
): Promise<DocumentoOrganizacao> {
  const normalizado: DocumentoOrganizacao = {
    ...documento,
    paginas: ordenarPaginasDocumento(documento.paginas),
    atualizadoEmIso: new Date().toISOString(),
  };

  const validacao = esquemaDocumentoOrganizacao.safeParse(normalizado);
  if (!validacao.success) {
    const primeiraMensagem =
      validacao.error.issues[0]?.message ?? "Verifique os campos do documento antes de salvar.";
    throw new ErroValidacaoDominio(primeiraMensagem);
  }

  const dadosLimpos = removerCamposIndefinidosParaFirestore(validacao.data);

  try {
    const { bancoDados } = obterServicosClienteFirebase();
    const referencia = doc(
      bancoDados,
      "organizacoes",
      documento.organizacaoId,
      "cardapios",
      documento.id,
    );
    await setDoc(referencia, dadosLimpos);
    return validacao.data;
  } catch (erro) {
    throw traduzirErroAutenticacaoFirebase(erro);
  }
}

export async function excluirDocumentoOrganizacaoCliente(
  documento: Pick<DocumentoOrganizacao, "id" | "organizacaoId" | "caminhoPdfStorageOpcional" | "paginas">,
): Promise<void> {
  try {
    const { bancoDados } = obterServicosClienteFirebase();
    const referencia = doc(
      bancoDados,
      "organizacoes",
      documento.organizacaoId,
      "cardapios",
      documento.id,
    );
    await deleteDoc(referencia);

    const caminhosParaLimpar: (string | undefined)[] = [
      documento.caminhoPdfStorageOpcional,
      ...documento.paginas.map((p: PaginaDocumento) => p.caminhoStorageOpcional),
    ];
    await removerArquivosDocumentoStorage(caminhosParaLimpar);
  } catch (erro) {
    throw traduzirErroAutenticacaoFirebase(erro);
  }
}

