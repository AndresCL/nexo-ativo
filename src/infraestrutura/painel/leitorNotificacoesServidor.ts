import { obterServicosAdminFirebase } from "@/infraestrutura/firebase/adminFirebase";
import { esquemaConfiguracaoEmailOrganizacao } from "@/validacoes/esquemaConfiguracaoEmail";
import {
  esquemaConfiguracaoWhatsapp,
  mascararTelefone,
} from "@/dominio/notificacoes/tiposNotificacoes";

/** Deve ser chamado somente após autorizar o usuário na organização. */
export async function lerCanaisNotificacao(organizacaoId: string) {
  const banco = obterServicosAdminFirebase().bancoDadosAdmin;
  const ref = banco.collection("organizacoes").doc(organizacaoId).collection("configuracoes");
  const [emailDoc, whatsappDoc] = await Promise.all([
    ref.doc("email").get(),
    ref.doc("whatsapp").get(),
  ]);
  const email = esquemaConfiguracaoEmailOrganizacao.safeParse(emailDoc.data());
  const whatsapp = esquemaConfiguracaoWhatsapp.safeParse(whatsappDoc.data());
  const emailAtivo =
    email.success &&
    email.data.organizacaoId === organizacaoId &&
    email.data.notificarEquipeNovasSolicitacoes &&
    email.data.emailsDestinatariosEquipe.length > 0;
  const whatsappAtivo =
    whatsapp.success &&
    whatsapp.data.organizacaoId === organizacaoId &&
    whatsapp.data.habilitado &&
    whatsapp.data.destinatariosAutorizados &&
    whatsapp.data.destinatarios.length > 0;
  return {
    email: email.success ? email.data : null,
    whatsapp: whatsapp.success ? whatsapp.data : null,
    emailAtivo,
    whatsappAtivo,
    algumCanalConfigurado: Boolean(emailAtivo || whatsappAtivo),
  };
}
export async function lerHistoricoWhatsapp(organizacaoId: string) {
  const snapshot = await obterServicosAdminFirebase()
    .bancoDadosAdmin.collection("filaNotificacoesWhatsapp")
    .where("organizacaoId", "==", organizacaoId)
    .orderBy("criadoEmIso", "desc")
    .limit(20)
    .get();
  return snapshot.docs.map((doc) => {
    const d = doc.data();
    return {
      id: doc.id,
      estado: String(d.estado),
      tipo: d.tipo === "agendamento" ? "agendamento" : "solicitacao",
      destinatario: mascararTelefone(String(d.destinatario)),
      criadoEmIso: String(d.criadoEmIso),
      motivo: typeof d.motivo === "string" ? d.motivo : "",
    };
  });
}
