import { createHmac, timingSafeEqual } from "node:crypto";
import type { Firestore } from "firebase-admin/firestore";
import { z } from "zod";
import {
  estadoAposWebhook,
  type EstadoEnvioWhatsapp,
} from "../../../src/dominio/notificacoes/tiposNotificacoes";
import { chaveMensagemWhatsapp } from "./filaWhatsapp";

export function validarAssinaturaWhatsapp(
  corpo: Buffer,
  assinatura: string | undefined,
  segredo: string,
): boolean {
  if (!segredo || !assinatura || !/^sha256=[a-f0-9]{64}$/.test(assinatura)) return false;
  const esperado = createHmac("sha256", segredo).update(corpo).digest();
  return timingSafeEqual(esperado, Buffer.from(assinatura.slice(7), "hex"));
}
const esquemaEvento = z.object({
  object: z.literal("whatsapp_business_account"),
  entry: z
    .array(
      z.object({
        changes: z
          .array(
            z.object({
              value: z.object({
                metadata: z.object({ phone_number_id: z.string() }).optional(),
                statuses: z
                  .array(
                    z.object({
                      id: z.string().min(1).max(512),
                      status: z.enum(["sent", "delivered", "read", "failed"]),
                      timestamp: z.string().regex(/^\d+$/),
                      errors: z.array(z.object({ code: z.number() })).optional(),
                    }),
                  )
                  .max(100)
                  .optional(),
              }),
            }),
          )
          .max(100),
      }),
    )
    .max(100),
});

/** Persiste somente metadados de entrega. Não guarda corpo, respostas, contatos nem conversas. */
export async function processarStatusWhatsapp(
  banco: Firestore,
  corpo: unknown,
  remetenteId: string,
) {
  const evento = esquemaEvento.safeParse(corpo);
  if (!evento.success) return;
  for (const entrada of evento.data.entry)
    for (const mudanca of entrada.changes) {
      if (mudanca.value.metadata?.phone_number_id !== remetenteId) continue;
      for (const status of mudanca.value.statuses ?? []) {
        const refEvento = banco
          .collection("eventosEntregaWhatsapp")
          .doc(chaveMensagemWhatsapp(status.id));
        await banco.runTransaction(async (tx) => {
          const previo = await tx.get(refEvento);
          const anteriores = previo.data();
          if (anteriores && Number(anteriores.timestamp) > Number(status.timestamp)) return;
          const estado = estadoAposWebhook(
            (anteriores?.estado as EstadoEnvioWhatsapp) ?? "aceita",
            status.status,
          );
          tx.set(refEvento, {
            status:
              estado === "lida"
                ? "read"
                : estado === "entregue"
                  ? "delivered"
                  : estado === "falhou"
                    ? "failed"
                    : "sent",
            estado,
            timestamp: status.timestamp,
            codigoErro: status.errors?.[0]?.code ?? null,
            expiraEmMs: Date.now() + 30 * 86_400_000,
          });
        });
        const avisos = await banco
          .collection("filaNotificacoesWhatsapp")
          .where("mensagemId", "==", status.id)
          .limit(1)
          .get();
        for (const aviso of avisos.docs)
          await banco.runTransaction(async (tx) => {
            const atual = await tx.get(aviso.ref);
            const ultimoEvento = await tx.get(refEvento);
            if (!atual.exists) return;
            tx.update(aviso.ref, {
              estado: estadoAposWebhook(atual.data()?.estado, ultimoEvento.data()?.status),
              atualizadoEmIso: new Date().toISOString(),
              ...(status.status === "failed"
                ? { motivo: `META_${status.errors?.[0]?.code ?? "FALHA_ENTREGA"}` }
                : {}),
            });
          });
      }
    }
}
