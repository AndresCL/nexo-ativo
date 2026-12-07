import {
  ordenarDocumentosAtivos,
  ordenarPaginasDocumento,
  type DocumentoOrganizacao,
} from "@/dominio/entidades/documentoDigital";
import { obterServicosAdminFirebase } from "@/infraestrutura/firebase/adminFirebase";
import { esquemaDocumentoOrganizacao } from "@/validacoes/esquemasDocumentoDigital";

export async function listarDocumentosOrganizacaoServidor(
  organizacaoId: string,
): Promise<readonly DocumentoOrganizacao[]> {
  const { bancoDadosAdmin } = obterServicosAdminFirebase();
  const snap = await bancoDadosAdmin
    .collection("organizacoes")
    .doc(organizacaoId)
    .collection("cardapios")
    .get();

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
}

export async function listarDocumentosPublicosServidor(
  organizacaoId: string,
): Promise<readonly DocumentoOrganizacao[]> {
  const todos = await listarDocumentosOrganizacaoServidor(organizacaoId);
  return ordenarDocumentosAtivos(todos);
}

