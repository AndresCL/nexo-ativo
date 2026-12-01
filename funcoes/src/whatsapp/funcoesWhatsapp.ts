import { onDocumentCreated } from "firebase-functions/v2/firestore";
import { onSchedule } from "firebase-functions/v2/scheduler";
import { onRequest } from "firebase-functions/v2/https";
import { defineSecret, defineString } from "firebase-functions/params";
import { obterAdminFuncoes } from "../seguranca/adminInicializado";
import { AdaptadorWhatsappCloudApi } from "./adaptadorWhatsapp";
import { processarItemWhatsapp } from "./filaWhatsapp";
import { processarStatusWhatsapp, validarAssinaturaWhatsapp } from "./webhookWhatsapp";

const token = defineSecret("WHATSAPP_ACCESS_TOKEN");
const segredo = defineSecret("WHATSAPP_APP_SECRET");
const verificacao = defineSecret("WHATSAPP_VERIFY_TOKEN");
const habilitado = defineString("WHATSAPP_ENVIOS_HABILITADOS", { default: "false" });
const remetente = defineString("WHATSAPP_PHONE_NUMBER_ID", { default: "859555860583707" });
const versao = defineString("WHATSAPP_GRAPH_VERSION", { default: "v27.0" });
const templateId = defineString("WHATSAPP_TEMPLATE_ID", { default: "1859521625076418" });
const templateAgendamentoId = defineString("WHATSAPP_TEMPLATE_AGENDAMENTO_ID", { default: "" });

function provedor() {
  return new AdaptadorWhatsappCloudApi({
    token: token.value(),
    remetenteId: remetente.value(),
    versao: versao.value(),
    templateId: templateId.value(),
    templateAgendamentoId: templateAgendamentoId.value(),
  });
}
function enviosPermitidos() {
  // Testes locais nunca disparam mensagens reais, mesmo se um segredo estiver disponível.
  return process.env.FUNCTIONS_EMULATOR !== "true" && habilitado.value() === "true";
}
export const despacharNotificacaoWhatsapp = onDocumentCreated(
  {
    document: "filaNotificacoesWhatsapp/{envioId}",
    region: "southamerica-east1",
    secrets: [token],
    retry: true,
    maxInstances: 3,
    concurrency: 10,
  },
  async (evento) => {
    if (!enviosPermitidos()) return;
    await processarItemWhatsapp(obterAdminFuncoes().bancoDados, evento.params.envioId, provedor());
  },
);

export const retomarNotificacoesWhatsapp = onSchedule(
  { schedule: "every 5 minutes", secrets: [token], maxInstances: 1, region: "southamerica-east1" },
  async () => {
    const { bancoDados } = obterAdminFuncoes();
    // Histórico operacional enxuto, sem conservar destinatários indefinidamente.
    const corte = Date.now() - 30 * 86_400_000;
    for (const [colecao, campo, valor] of [
      ["filaNotificacoesWhatsapp", "criadoEmIso", new Date(corte).toISOString()],
      ["eventosEntregaWhatsapp", "expiraEmMs", Date.now()],
      ["consumoProtecaoNotificacoes", "expiraEmMs", Date.now()],
      ["alertasNotificacoes", "expiraEmMs", Date.now()],
    ] as const) {
      const antigos = await bancoDados
        .collection(colecao)
        .where(campo, "<=", valor)
        .limit(100)
        .get();
      if (!antigos.empty) {
        const lote = bancoDados.batch();
        antigos.docs.forEach((doc) => lote.delete(doc.ref));
        await lote.commit();
      }
    }
    if (!enviosPermitidos()) return;
    const agora = Date.now();
    const pendentes = await bancoDados
      .collection("filaNotificacoesWhatsapp")
      .where("estado", "in", ["pendente", "processando"])
      .where("proximaTentativaEmMs", "<=", agora)
      .limit(50)
      .get();
    for (const aviso of pendentes.docs)
      await processarItemWhatsapp(bancoDados, aviso.id, provedor(), agora);
  },
);

export const webhookWhatsapp = onRequest(
  { secrets: [segredo, verificacao], cors: false, region: "southamerica-east1" },
  async (req, res) => {
    if (req.method === "GET") {
      if (
        req.query["hub.mode"] === "subscribe" &&
        typeof req.query["hub.verify_token"] === "string" &&
        verificacao.value() &&
        req.query["hub.verify_token"] === verificacao.value() &&
        typeof req.query["hub.challenge"] === "string"
      ) {
        res.status(200).type("text/plain").send(req.query["hub.challenge"]);
      } else res.sendStatus(403);
      return;
    }
    if (req.method !== "POST") {
      res.sendStatus(405);
      return;
    }
    if (!validarAssinaturaWhatsapp(req.rawBody, req.get("X-Hub-Signature-256"), segredo.value())) {
      res.sendStatus(403);
      return;
    }
    try {
      await processarStatusWhatsapp(obterAdminFuncoes().bancoDados, req.body, remetente.value());
      res.sendStatus(200);
    } catch {
      // Sem payloads ou dados pessoais nos logs; 503 solicita nova entrega à Meta.
      res.sendStatus(503);
    }
  },
);
