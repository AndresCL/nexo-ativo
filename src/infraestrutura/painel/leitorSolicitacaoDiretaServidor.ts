import type { Firestore } from "firebase-admin/firestore";
import type {
  MembroOrganizacao,
  Organizacao,
  UsuarioAutenticado,
} from "@/dominio/entidades/autenticacaoEOrganizacao";
import { ehTokenSolicitacaoValido } from "@/dominio/notificacoes/linksSolicitacao";
import { verificarPermissaoOrganizacao } from "@/dominio/permissoes/autorizadorOrganizacao";

/** O token localiza o registro, mas não concede acesso nem substitui a sessão. */
export async function localizarSolicitacaoAutorizada(
  banco: Firestore,
  usuario: UsuarioAutenticado,
  token: string,
): Promise<{ organizacaoId: string; solicitacaoId: string } | null> {
  if (!ehTokenSolicitacaoValido(token)) return null;
  const link = (await banco.collection("linksSolicitacoes").doc(token).get()).data();
  if (
    !link ||
    typeof link.organizacaoId !== "string" ||
    typeof link.solicitacaoId !== "string" ||
    link.organizacaoId.includes("/") ||
    link.solicitacaoId.includes("/")
  )
    return null;
  const ref = banco.collection("organizacoes").doc(link.organizacaoId);
  const [org, membro] = await Promise.all([
    ref.get(),
    ref.collection("membros").doc(usuario.uid).get(),
  ]);
  if (
    !org.exists ||
    !verificarPermissaoOrganizacao(
      usuario,
      org.data() as Organizacao,
      membro.exists ? (membro.data() as MembroOrganizacao) : null,
      "visualizar_painel",
    )
  )
    return null;
  return { organizacaoId: link.organizacaoId, solicitacaoId: link.solicitacaoId };
}
