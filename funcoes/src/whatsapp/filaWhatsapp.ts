import { createHash } from "node:crypto";
import type { Firestore } from "firebase-admin/firestore";
import {
  esquemaConfiguracaoWhatsapp,
  estadoAposWebhook,
  type NotificacaoWhatsappPendente,
} from "../../../src/dominio/notificacoes/tiposNotificacoes";
import { ErroEnvioWhatsapp, type PortaEnvioWhatsapp } from "./adaptadorWhatsapp";
import { reservarCotaWhatsapp } from "../../../src/infraestrutura/notificacoes/protecaoAbusoServidor";

export function chaveFilaWhatsapp(token: string, destinatario: string): string {
  return createHash("sha256").update(`${token}:${destinatario}`).digest("hex");
}
export function chaveMensagemWhatsapp(id: string): string {
  return createHash("sha256").update(id).digest("hex");
}

export async function processarItemWhatsapp(
  banco: Firestore,
  id: string,
  provedor: PortaEnvioWhatsapp,
  agora = Date.now(),
): Promise<void> {
  const ref = banco.collection("filaNotificacoesWhatsapp").doc(id);
  const item = await banco.runTransaction(async (tx) => {
    const snap = await tx.get(ref);
    if (!snap.exists) return null;
    const dados = snap.data() as NotificacaoWhatsappPendente;
    if (dados.estado === "processando" && dados.proximaTentativaEmMs <= agora) {
      tx.update(ref, {
        estado: "incerto",
        motivo: "PROCESSAMENTO_INTERROMPIDO",
        atualizadoEmIso: new Date(agora).toISOString(),
      });
      return null;
    }
    if (dados.estado !== "pendente" || dados.proximaTentativaEmMs > agora) return null;
    if (dados.expiraEmMs <= agora || dados.tentativas >= 12) {
      tx.update(ref, { estado: "falhou", motivo: "PRAZO_OU_TENTATIVAS_ESGOTADOS" });
      return null;
    }
    tx.update(ref, {
      estado: "processando",
      tentativas: dados.tentativas + 1,
      proximaTentativaEmMs: agora + 120_000,
      atualizadoEmIso: new Date(agora).toISOString(),
    });
    return dados;
  });
  if (!item) return;
  try {
    const orgRef = banco.collection("organizacoes").doc(item.organizacaoId);
    const agenda = item.tipo === "agendamento";
    const [org, config, registro] = await Promise.all([
      orgRef.get(),
      orgRef.collection("configuracoes").doc("whatsapp").get(),
      (item.tipo === "agendamento"
        ? orgRef.collection("agendamentos").doc(item.agendamentoId)
        : orgRef.collection("solicitacoes").doc(item.solicitacaoId)
      ).get(),
    ]);
    const validacao = esquemaConfiguracaoWhatsapp.safeParse(config.data());
    if (
      !org.exists ||
      org.data()?.situacao !== "ativa" ||
      !registro.exists ||
      !validacao.success ||
      validacao.data.organizacaoId !== item.organizacaoId ||
      !(agenda ? validacao.data.notificarAgendamentos === true : validacao.data.habilitado) ||
      !validacao.data.destinatariosAutorizados ||
      !validacao.data.destinatarios.includes(item.destinatario)
    ) {
      await ref.update({
        estado: "cancelada",
        motivo: "CANAL_DESATIVADO_OU_DESTINATARIO_REMOVIDO",
      });
      return;
    }
    if (agenda && registro.data()?.situacao !== "confirmado") {
      await ref.update({ estado: "cancelada", motivo: "AGENDAMENTO_NAO_CONFIRMADO" });
      return;
    }
    const formularioPublicado =
      !agenda && validacao.data.incluirNomeFormulario
        ? await banco
            .collection("paginasPublicadas")
            .doc(item.organizacaoId)
            .collection("microfluxosPublicados")
            .doc(String(registro.data()?.microfluxoId))
            .get()
        : null;
    // Nunca encaminhar o título recebido do navegador nem respostas livres do visitante.
    const formulario =
      formularioPublicado?.exists && formularioPublicado.data()?.ativo === true
        ? String(formularioPublicado.data()?.titulo ?? "Formulário da vitrine")
        : "Formulário da vitrine";
    const cota = await reservarCotaWhatsapp(banco, item.organizacaoId, agora);
    if (!cota.permitido) {
      await ref.update({
        estado: "bloqueada",
        motivo: cota.motivo,
        atualizadoEmIso: new Date(agora).toISOString(),
      });
      return;
    }
    const comum = {
      empresa: String(org.data()?.nome ?? ""),
      token: item.token,
      destinatario: item.destinatario,
    };
    const mensagemId = await provedor.enviar(
      agenda
        ? {
            ...comum,
            tipo: "agendamento",
            dataIso: String(registro.data()?.dataIso ?? ""),
            horarioInicio: String(registro.data()?.horarioInicio ?? ""),
          }
        : { ...comum, formulario },
    );
    await banco.runTransaction(async (tx) => {
      const entrega = await tx.get(
        banco.collection("eventosEntregaWhatsapp").doc(chaveMensagemWhatsapp(mensagemId)),
      );
      const atual = await tx.get(ref);
      tx.update(ref, {
        estado: estadoAposWebhook(
          (atual.data()?.estado === "processando" ? "aceita" : atual.data()?.estado) ?? "aceita",
          entrega.data()?.status ?? "",
        ),
        mensagemId,
        motivo: "",
        atualizadoEmIso: new Date().toISOString(),
      });
    });
  } catch (erro) {
    const falha =
      erro instanceof ErroEnvioWhatsapp
        ? erro
        : new ErroEnvioWhatsapp("RESULTADO_ENVIO_DESCONHECIDO", false, true);
    await banco.runTransaction(async (tx) => {
      const atual = await tx.get(ref);
      if (atual.data()?.estado !== "processando") return;
      tx.update(ref, {
        estado: falha.resultadoIncerto
          ? "incerto"
          : falha.podeTentarNovamente
            ? "pendente"
            : "falhou",
        motivo: falha.codigo,
        proximaTentativaEmMs: agora + Math.min(3_600_000, 60_000 * 2 ** item.tentativas),
        atualizadoEmIso: new Date().toISOString(),
      });
    });
  }
}
