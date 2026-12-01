import { z } from "zod";

export const esquemaConfiguracaoWhatsapp = z
  .object({
    organizacaoId: z
      .string()
      .min(1)
      .max(120)
      .regex(/^[^/]+$/),
    habilitado: z.boolean(),
    // Ausência em configurações existentes mantém os avisos da Agenda desligados.
    notificarAgendamentos: z.boolean().optional(),
    destinatarios: z
      .array(z.string().regex(/^\+[1-9]\d{7,14}$/, "Informe o número com +, país e DDD."))
      .max(1, "Informe somente um destinatário de WhatsApp por cliente."),
    destinatariosAutorizados: z.boolean(),
    incluirNomeFormulario: z.boolean().default(false),
    atualizadoEmIso: z.string().optional(),
  })
  .strict()
  .superRefine((dados, ctx) => {
    if (
      (dados.habilitado || dados.notificarAgendamentos) &&
      (!dados.destinatarios.length || !dados.destinatariosAutorizados)
    ) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        message: "Confirme o destinatário autorizado antes de ativar os alertas.",
      });
    }
  });
export type ConfiguracaoWhatsappOrganizacao = z.infer<typeof esquemaConfiguracaoWhatsapp>;
export type EstadoEnvioWhatsapp =
  | "pendente"
  | "processando"
  | "aceita"
  | "enviada"
  | "entregue"
  | "lida"
  | "falhou"
  | "incerto"
  | "cancelada"
  | "bloqueada";
interface BaseNotificacaoWhatsappPendente {
  readonly organizacaoId: string;
  readonly token: string;
  readonly destinatario: string;
  readonly estado: EstadoEnvioWhatsapp;
  readonly tentativas: number;
  readonly proximaTentativaEmMs: number;
  readonly criadoEmIso: string;
  readonly atualizadoEmIso: string;
  readonly expiraEmMs: number;
  readonly mensagemId?: string;
  readonly motivo?: string;
}
export type NotificacaoWhatsappPendente = BaseNotificacaoWhatsappPendente &
  (
    | { readonly tipo?: "solicitacao"; readonly solicitacaoId: string }
    | { readonly tipo: "agendamento"; readonly agendamentoId: string }
  );

export function mascararTelefone(numero: string): string {
  return `•••• ${numero.slice(-4)}`;
}

/** Não copia respostas, telefone ou nome do lead para a mensagem externa. */
export function parametrosAvisoSolicitacao(empresa: string, formulario: string, token: string) {
  const limpar = (texto: string, limite: number) =>
    texto
      .replace(/[\r\n\t]+/g, " ")
      .replace(/\s+/g, " ")
      .trim()
      .slice(0, limite);
  return {
    empresa: limpar(empresa, 36),
    formulario: limpar(formulario, 100),
    protocolo: token.slice(0, 8).toUpperCase(),
  };
}

export function estadoAposWebhook(
  atual: EstadoEnvioWhatsapp,
  recebido: string,
): EstadoEnvioWhatsapp {
  if (atual === "lida") return atual;
  if (recebido === "read") return "lida";
  if (atual === "entregue") return atual;
  if (recebido === "delivered") return "entregue";
  if (atual === "falhou") return atual;
  if (recebido === "failed") return "falhou";
  if (recebido === "sent") return "enviada";
  return atual;
}
