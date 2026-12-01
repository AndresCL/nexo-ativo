import { initializeApp, deleteApp, type App } from "firebase-admin/app";
import { getFirestore, type Firestore } from "firebase-admin/firestore";
import { afterAll, beforeAll, beforeEach, describe, expect, it } from "vitest";
import { randomUUID } from "node:crypto";
import { aplicarMigracaoNotificacoesAtomica } from "../../scripts/migrarNotificacoesOrganizacoes";

describe("Migração de notificações no Firestore real do emulador", () => {
  let app: App;
  let banco: Firestore;
  const hostAnterior = process.env.FIRESTORE_EMULATOR_HOST;
  const limpar = async () => {
    for (const nome of [
      "organizacoes",
      "politicasNotificacoes",
      "suspensoesNotificacoes",
      "registrosAuditoria",
      "paginasPublicadas",
      "cobrancas",
    ])
      await banco.recursiveDelete(banco.collection(nome));
  };
  beforeAll(() => {
    process.env.FIRESTORE_EMULATOR_HOST = "127.0.0.1:8080";
    app = initializeApp({ projectId: "demo-fluxo-migracao-regras" }, `migracao-${randomUUID()}`);
    banco = getFirestore(app);
  });
  beforeEach(limpar);
  afterAll(async () => {
    await limpar();
    await deleteApp(app);
    if (hostAnterior === undefined) delete process.env.FIRESTORE_EMULATOR_HOST;
    else process.env.FIRESTORE_EMULATOR_HOST = hostAnterior;
  });
  it("cria somente lacunas, preserva dados existentes e reexecução não faz gravações", async () => {
    const existentes = {
      "organizacoes/pago": {
        resumoDireitosPlano: { planoCodigo: "pro", situacaoAssinatura: "ativa" },
      },
      "organizacoes/avaliacao": { resumoDireitosPlano: { planoCodigo: "avaliacao_inicial" } },
      "organizacoes/pago/configuracoes/email": {
        organizacaoId: "pago",
        notificarEquipeNovasSolicitacoes: true,
        emailsDestinatariosEquipe: ["equipe@example.com"],
        enviarConfirmacaoVisitante: true,
        atualizadoEmIso: "2026-11-30T12:00:00.000Z",
      },
      "organizacoes/pago/solicitacoes/antiga": { id: "antiga", situacao: "nova" },
      "paginasPublicadas/pago": { publicado: true },
      "cobrancas/recebida": { situacao: "recebida" },
      "suspensoesNotificacoes/global": { suspenso: false },
    };
    for (const [path, dados] of Object.entries(existentes)) await banco.doc(path).set(dados);
    expect(await aplicarMigracaoNotificacoesAtomica(banco, ["pago", "avaliacao"])).toBe(6);
    for (const [path, dados] of Object.entries(existentes))
      expect((await banco.doc(path).get()).data()).toEqual(dados);
    expect(await aplicarMigracaoNotificacoesAtomica(banco, ["pago", "avaliacao"])).toBe(0);
    expect((await banco.collection("registrosAuditoria").get()).size).toBe(1);
    expect((await banco.collection("filaNotificacoesWhatsapp").get()).empty).toBe(true);
  });
  it("falha em uma organização não grava nem o global nem as lacunas de outra", async () => {
    await banco.doc("organizacoes/valida").set({ situacao: "ativa" });
    await banco.doc("organizacoes/invalida").set({ situacao: "ativa" });
    await banco
      .doc("organizacoes/invalida/configuracoes/email")
      .set({ emailsDestinatariosEquipe: ["a@example.com", "b@example.com"] });
    await expect(
      aplicarMigracaoNotificacoesAtomica(banco, ["valida", "invalida"]),
    ).rejects.toThrow();
    expect((await banco.doc("politicasNotificacoes/global").get()).exists).toBe(false);
    expect((await banco.collection("organizacoes/valida/configuracoes").get()).empty).toBe(true);
    expect((await banco.collection("registrosAuditoria").get()).empty).toBe(true);
  });
});
