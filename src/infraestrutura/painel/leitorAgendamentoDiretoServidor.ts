import type { Firestore } from "firebase-admin/firestore";
import type { AgendamentoAgenda } from "@/dominio/agenda/tiposAgenda";
import type {
  MembroOrganizacao,
  Organizacao,
  UsuarioAutenticado,
} from "@/dominio/entidades/autenticacaoEOrganizacao";
import { verificarPermissaoOrganizacao } from "@/dominio/permissoes/autorizadorOrganizacao";
import { ehTokenSolicitacaoValido } from "@/dominio/notificacoes/linksSolicitacao";

/** O UUID só localiza a reserva; a sessão e o vínculo com a organização concedem acesso. */
export async function localizarAgendamentoAutorizado(
  banco: Firestore,
  usuario: UsuarioAutenticado,
  token: string,
) {
  if (!ehTokenSolicitacaoValido(token)) return null;
  const link = (await banco.collection("linksAgendamentos").doc(token).get()).data();
  if (
    !link ||
    typeof link.organizacaoId !== "string" ||
    typeof link.agendamentoId !== "string" ||
    !link.organizacaoId ||
    !link.agendamentoId ||
    /\//.test(link.organizacaoId + link.agendamentoId)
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
  const registro = await ref.collection("agendamentos").doc(link.agendamentoId).get();
  const dados = registro.data() as AgendamentoAgenda | undefined;
  if (
    !dados ||
    dados.organizacaoId !== link.organizacaoId ||
    dados.id !== link.agendamentoId ||
    dados.tokenAcesso !== token
  )
    return null;
  return { organizacao: org.data() as Organizacao, agendamento: dados };
}
