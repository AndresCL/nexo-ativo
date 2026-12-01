import { initializeApp, deleteApp } from "firebase-admin/app";
import { getFirestore } from "firebase-admin/firestore";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { randomUUID } from "node:crypto";
import {
  escopoProtecao,
  reservarCotaWhatsapp,
} from "../../src/infraestrutura/notificacoes/protecaoAbusoServidor";
import { POLITICA_ORGANIZACAO } from "../../src/dominio/notificacoes/politicaProtecao";

describe("Cotas WhatsApp com transações reais no emulador", () => {
  const anterior = process.env.FIRESTORE_EMULATOR_HOST;
  const app = initializeApp(
    { projectId: "demo-fluxo-cotas-regras" },
    `teste-cotas-${randomUUID()}`,
  );
  let banco: ReturnType<typeof getFirestore>;
  beforeAll(() => {
    process.env.FIRESTORE_EMULATOR_HOST = "127.0.0.1:8080";
    banco = getFirestore(app);
  });
  afterAll(async () => {
    await deleteApp(app);
    if (anterior === undefined) delete process.env.FIRESTORE_EMULATOR_HOST;
    else process.env.FIRESTORE_EMULATOR_HOST = anterior;
  });
  it("duas reservas concorrentes disputam a última vaga, sem ultrapassar o teto", async () => {
    const org = `org-${randomUUID()}`;
    const escopo = escopoProtecao(org);
    await banco
      .collection("politicasNotificacoes")
      .doc(escopo)
      .set({
        politica: { ...POLITICA_ORGANIZACAO, cotasWhatsapp: { hora: 1, dia: 1, mes: 1 } },
      });
    const resultados = await Promise.all([
      reservarCotaWhatsapp(banco, org),
      reservarCotaWhatsapp(banco, org),
    ]);
    expect(resultados.filter((r) => r.permitido)).toHaveLength(1);
    const consumo = await banco
      .collection("consumoProtecaoNotificacoes")
      .where("escopo", "==", escopo)
      .get();
    expect(consumo.size).toBe(3);
    expect(consumo.docs.every((d) => d.data().quantidade === 1)).toBe(true);
    // Limpa apenas o projeto isolado exclusivo deste arquivo.
    for (const nome of [
      "politicasNotificacoes",
      "consumoProtecaoNotificacoes",
      "alertasNotificacoes",
    ])
      await banco.recursiveDelete(banco.collection(nome));
  });
});
