import { z } from "zod";
import type { Firestore } from "firebase-admin/firestore";
import type {
  MembroOrganizacao,
  Organizacao,
  UsuarioAutenticado,
} from "@/dominio/entidades/autenticacaoEOrganizacao";
import { exigirPermissaoOrganizacao } from "@/dominio/permissoes/autorizadorOrganizacao";
import { esquemaConfiguracaoEmailOrganizacao } from "@/validacoes/esquemaConfiguracaoEmail";
import { esquemaConfiguracaoWhatsapp } from "@/dominio/notificacoes/tiposNotificacoes";

export const esquemaSalvarNotificacoes = z
  .object({
    organizacaoId: z
      .string()
      .min(1)
      .max(120)
      .regex(/^[^/]+$/),
    email: esquemaConfiguracaoEmailOrganizacao,
    whatsapp: esquemaConfiguracaoWhatsapp,
  })
  .strict()
  .superRefine((valor, contexto) => {
    if (
      valor.organizacaoId !== valor.email.organizacaoId ||
      valor.organizacaoId !== valor.whatsapp.organizacaoId
    ) {
      contexto.addIssue({
        code: z.ZodIssueCode.custom,
        message: "Configuração de outra organização.",
      });
    }
  });

export async function salvarNotificacoesOrganizacao(
  banco: Firestore,
  usuario: UsuarioAutenticado,
  entrada: unknown,
) {
  const dados = esquemaSalvarNotificacoes.parse(entrada);
  const ref = banco.collection("organizacoes").doc(dados.organizacaoId);
  const agora = new Date().toISOString();
  await banco.runTransaction(async (tx) => {
    const [org, membro] = await Promise.all([
      tx.get(ref),
      tx.get(ref.collection("membros").doc(usuario.uid)),
    ]);
    if (!org.exists) throw new Error("Organização não encontrada.");
    exigirPermissaoOrganizacao(
      usuario,
      org.data() as Organizacao,
      membro.exists ? (membro.data() as MembroOrganizacao) : null,
      "editar_aparencia_e_conteudo",
    );
    // Substituição estrita: limpar Reply-To deve realmente remover o campo antigo.
    tx.set(ref.collection("configuracoes").doc("email"), {
      ...dados.email,
      atualizadoEmIso: agora,
    });
    tx.set(ref.collection("configuracoes").doc("whatsapp"), {
      ...dados.whatsapp,
      destinatarios: [...new Set(dados.whatsapp.destinatarios)],
      atualizadoEmIso: agora,
    });
    tx.set(banco.collection("registrosAuditoria").doc(), {
      acao: "CONFIGURAR_NOTIFICACOES",
      atorUsuarioId: usuario.uid,
      organizacaoAlvoId: dados.organizacaoId,
      detalhes: {
        emailAtivo: dados.email.notificarEquipeNovasSolicitacoes,
        emailConfirmacaoAgendamentoAtivo: dados.email.enviarConfirmacaoAgendamentoVisitante ?? true,
        whatsappAtivo: dados.whatsapp.habilitado,
        whatsappAgendamentosAtivo: dados.whatsapp.notificarAgendamentos === true,
        quantidadeDestinatariosWhatsapp: dados.whatsapp.destinatarios.length,
        destinatariosAutorizados: dados.whatsapp.destinatariosAutorizados,
      },
      criadoEmIso: agora,
    });
  });
}
