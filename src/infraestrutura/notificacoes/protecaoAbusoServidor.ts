import { createHash, createHmac } from "node:crypto";
import type { Firestore, Transaction } from "firebase-admin/firestore";
import {
  esquemaPoliticaProtecao,
  esquemaControleProtecao,
  POLITICA_GLOBAL,
  POLITICA_ORGANIZACAO,
} from "../../dominio/notificacoes/politicaProtecao";
import { exigirPrivilegioFundador } from "../../dominio/permissoes/autorizadorOrganizacao";
import type { UsuarioAutenticado } from "../../dominio/entidades/autenticacaoEOrganizacao";

const hash = (valor: string) => createHash("sha256").update(valor).digest("hex");
export const escopoProtecao = (org: string | null) =>
  org === null ? "global" : `org-${hash(org)}`;
const janela = (agora: number, periodo: string) => {
  const iso = new Date(agora).toISOString();
  return iso.slice(
    0,
    periodo === "mes" ? 7 : periodo === "dia" ? 10 : periodo === "hora" ? 13 : 16,
  );
};
function quantidade(valor: unknown) {
  const numero = valor === undefined ? 0 : valor;
  if (typeof numero !== "number" || !Number.isSafeInteger(numero) || numero < 0)
    throw new Error("CONTADOR_PROTECAO_INVALIDO");
  return numero;
}
function alerta(
  tx: Transaction,
  banco: Firestore,
  escopo: string,
  codigo: string,
  periodo: string,
  agora: number,
  org: string,
) {
  tx.set(banco.collection("alertasNotificacoes").doc(hash(`${escopo}:${codigo}:${periodo}`)), {
    escopo,
    organizacaoId: escopo === "global" ? null : org,
    codigo,
    janela: periodo,
    atualizadoEmIso: new Date(agora).toISOString(),
    expiraEmMs: agora + 90 * 86_400_000,
  });
}
function politica(dados: unknown, global: boolean) {
  if (dados === undefined) return global ? POLITICA_GLOBAL : POLITICA_ORGANIZACAO;
  // Documento malformado bloqueia a operação em vez de eliminar limites silenciosamente.
  return esquemaPoliticaProtecao.parse(dados);
}

/** Cada tentativa é cobrada da cota antes do POST, inclusive falhas/429. Sem restituição. */
export async function reservarCotaWhatsapp(banco: Firestore, org: string, agora = Date.now()) {
  return banco.runTransaction(async (tx) => {
    const escopos = ["global", escopoProtecao(org)];
    const contextos = await Promise.all(
      escopos.map(async (escopo, indice) => {
        const [config, suspensao] = await Promise.all([
          tx.get(banco.collection("politicasNotificacoes").doc(escopo)),
          tx.get(banco.collection("suspensoesNotificacoes").doc(escopo)),
        ]);
        return {
          escopo,
          limites: politica(config.data()?.politica, indice === 0).cotasWhatsapp,
          suspenso: suspensao.data()?.suspenso === true,
        };
      }),
    );
    if (contextos.some((c) => c.suspenso))
      return { permitido: false, motivo: "ENVIO_SUSPENSO_PELA_PLATAFORMA" };
    const contadores = await Promise.all(
      contextos.flatMap((c) =>
        (["hora", "dia", "mes"] as const).map(async (periodo) => {
          const chave = janela(agora, periodo);
          const ref = banco
            .collection("consumoProtecaoNotificacoes")
            .doc(hash(`whatsapp:${c.escopo}:${periodo}:${chave}`));
          const doc = await tx.get(ref);
          return {
            ref,
            atual: quantidade(doc.data()?.quantidade),
            limite: c.limites[periodo],
            escopo: c.escopo,
            periodo,
            chave,
          };
        }),
      ),
    );
    const esgotados = contadores.filter((c) => c.atual >= c.limite);
    if (esgotados.length) {
      for (const c of esgotados)
        alerta(
          tx,
          banco,
          c.escopo,
          `COTA_WHATSAPP_${c.periodo.toUpperCase()}`,
          c.chave,
          agora,
          org,
        );
      return { permitido: false, motivo: "COTA_WHATSAPP_ATINGIDA" };
    }
    for (const c of contadores) {
      tx.set(c.ref, {
        escopo: c.escopo,
        canal: "whatsapp",
        periodo: c.periodo,
        janela: c.chave,
        quantidade: c.atual + 1,
        limite: c.limite,
        expiraEmMs: agora + 65 * 86_400_000,
      });
      if (c.atual < Math.ceil(c.limite * 0.8) && c.atual + 1 >= Math.ceil(c.limite * 0.8))
        alerta(
          tx,
          banco,
          c.escopo,
          `CONSUMO_80_PERCENTO_${c.periodo.toUpperCase()}`,
          c.chave,
          agora,
          org,
        );
    }
    return { permitido: true, motivo: "" };
  });
}

/** Identidade derivada exclusivamente do IP observado no servidor, nunca de campos do formulário. */
export function identificarOrigemSubmissao(ip: string, segredo: string, agora = Date.now()) {
  if (!ip || segredo.length < 32) throw new Error("PROTECAO_ORIGEM_INDISPONIVEL");
  return createHmac("sha256", segredo)
    .update(`${janela(agora, "dia")}:${ip}`)
    .digest("hex");
}

/** Não persiste IP nem payload. Os bloqueios são confirmados antes de lançar erro no handler. */
export async function limitarSubmissoes(
  banco: Firestore,
  org: string,
  origem: string,
  agora = Date.now(),
) {
  return banco.runTransaction(async (tx) => {
    const escopos = ["global", escopoProtecao(org)];
    const politicas = await Promise.all(
      escopos.map(async (escopo, i) => {
        const doc = await tx.get(banco.collection("politicasNotificacoes").doc(escopo));
        return { escopo, politica: politica(doc.data()?.politica, i === 0) };
      }),
    );
    const descritores = politicas.flatMap((c) => [
      {
        escopo: c.escopo,
        periodo: "minuto",
        limite: c.politica.submissoesPorMinuto,
        origem: false,
      },
      { escopo: c.escopo, periodo: "hora", limite: c.politica.submissoesPorHora, origem: false },
    ]);
    // Limite da origem é global: trocar a organização não contorna o bloqueio.
    descritores.push(
      {
        escopo: `origem-${origem}`,
        periodo: "minuto",
        limite: politicas[0]!.politica.origemPorMinuto,
        origem: true,
      },
      {
        escopo: `origem-${origem}`,
        periodo: "hora",
        limite: politicas[0]!.politica.origemPorHora,
        origem: true,
      },
    );
    const contadores = await Promise.all(
      descritores.map(async (c) => {
        const chave = janela(agora, c.periodo);
        const ref = banco
          .collection("consumoProtecaoNotificacoes")
          .doc(hash(`submissao:${c.escopo}:${c.periodo}:${chave}`));
        const doc = await tx.get(ref);
        return { ...c, chave, ref, atual: quantidade(doc.data()?.quantidade) };
      }),
    );
    const bloqueados = contadores.filter((c) => c.atual >= c.limite);
    // IP isolado não pode suspender uma organização. Somente excesso agregado de submissões aceitas.
    for (const c of bloqueados.filter((c) => !c.origem)) {
      tx.set(banco.collection("suspensoesNotificacoes").doc(c.escopo), {
        suspenso: true,
        motivo: "VOLUME_ANORMAL_SUBMISSOES",
        atualizadoEmIso: new Date(agora).toISOString(),
      });
      alerta(tx, banco, c.escopo, "SUSPENSAO_VOLUME_ANORMAL", c.chave, agora, org);
    }
    if (bloqueados.length) return false;
    for (const c of contadores)
      tx.set(c.ref, {
        escopo: c.escopo,
        canal: "submissao",
        periodo: c.periodo,
        janela: c.chave,
        quantidade: c.atual + 1,
        limite: c.limite,
        expiraEmMs: agora + 2 * 86_400_000,
      });
    return true;
  });
}

export async function salvarControleProtecao(
  banco: Firestore,
  usuario: UsuarioAutenticado,
  entrada: unknown,
) {
  exigirPrivilegioFundador(usuario);
  const dados = esquemaControleProtecao.parse(entrada);
  const escopo = escopoProtecao(dados.organizacaoId);
  await banco.runTransaction(async (tx) => {
    if (dados.organizacaoId) {
      const org = await tx.get(banco.collection("organizacoes").doc(dados.organizacaoId));
      if (!org.exists) throw new Error("ORGANIZACAO_INEXISTENTE");
    }
    const atualizadoEmIso = new Date().toISOString();
    tx.set(banco.collection("politicasNotificacoes").doc(escopo), {
      politica: dados.politica,
      atualizadoEmIso,
    });
    tx.set(banco.collection("suspensoesNotificacoes").doc(escopo), {
      suspenso: dados.suspenso,
      motivo: dados.justificativa,
      atualizadoEmIso,
    });
    tx.set(banco.collection("registrosAuditoria").doc(), {
      acao: "CONTROLE_PROTECAO_NOTIFICACOES",
      usuarioId: usuario.uid,
      escopo,
      politica: dados.politica,
      suspenso: dados.suspenso,
      justificativa: dados.justificativa,
      criadoEmIso: atualizadoEmIso,
    });
  });
}
