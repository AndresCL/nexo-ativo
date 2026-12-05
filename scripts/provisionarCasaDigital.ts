import { loadEnvConfig } from "@next/env";
import { deleteApp, initializeApp } from "firebase-admin/app";
import { getFirestore } from "firebase-admin/firestore";
import { getStorage } from "firebase-admin/storage";
import {
  ID_ORG_CASA_DIGITAL,
  SLUG_CASA_DIGITAL,
  criarConfiguracaoAgendaCasaDigital,
  criarConfiguracaoPaginaCasaDigital,
  criarDadosOrganizacaoCasaDigital,
  criarExperienciasCasaDigital,
  criarIdentificadorPublicoCasaDigital,
  criarPaginaPublicadaCasaDigital,
  criarServicosPrincipaisCasaDigital,
  criarVideosYoutubeCasaDigital,
} from "./modelos/casaDigital";

async function provisionarCasaDigital() {
  loadEnvConfig(process.cwd());
  process.env.FIRESTORE_EMULATOR_HOST = "127.0.0.1:8080";
  process.env.FIREBASE_STORAGE_EMULATOR_HOST = "127.0.0.1:9199";

  const app = initializeApp(
    { projectId: "demo-fluxo", storageBucket: "demo-fluxo.appspot.com" },
    "provisionar-casa-digital",
  );

  try {
    const bucket = getStorage(app).bucket();
    const arquivos = [
      "hero.jpeg",
      "fundo-topo.webp",
      "servico-1.jpeg",
      "servico-2.jpeg",
      "servico-3.jpeg",
      "servico-4.jpeg",
      "servico-5.jpeg",
      "logo.webp",
    ];
    for (const arquivo of arquivos) {
      await bucket.upload(`/tmp/casadigital-midia/${arquivo}`, {
        destination: `organizacoes/${ID_ORG_CASA_DIGITAL}/imagens/${arquivo}`,
        metadata: {
          contentType: arquivo.endsWith(".webp") ? "image/webp" : "image/jpeg",
        },
      });
    }

    const banco = getFirestore(app);
    const agoraIso = new Date().toISOString();

    const organizacao = criarDadosOrganizacaoCasaDigital(agoraIso);
    const identificador = criarIdentificadorPublicoCasaDigital(agoraIso);
    const servicos = criarServicosPrincipaisCasaDigital(agoraIso);
    const agenda = criarConfiguracaoAgendaCasaDigital(agoraIso);
    const configuracaoPagina = criarConfiguracaoPaginaCasaDigital(agoraIso);
    const paginaPublicada = criarPaginaPublicadaCasaDigital(agoraIso);
    const experiencias = criarExperienciasCasaDigital(agoraIso);
    const videosYoutube = criarVideosYoutubeCasaDigital(agoraIso);

    await banco.doc(`organizacoes/${ID_ORG_CASA_DIGITAL}`).set(organizacao, { merge: true });
    await banco.doc(`identificadoresPublicos/${SLUG_CASA_DIGITAL}`).set(identificador, { merge: true });
    await banco.doc(`organizacoes/${ID_ORG_CASA_DIGITAL}/configuracoes/agenda`).set(agenda, { merge: true });
    await banco.doc(`organizacoes/${ID_ORG_CASA_DIGITAL}/configuracoes/videos`).set(videosYoutube, { merge: true });
    await banco
      .doc(`organizacoes/${ID_ORG_CASA_DIGITAL}/microfluxos/exp-videos-casa-digital`)
      .delete()
      .catch(() => {});
    await banco
      .doc(`paginasPublicadas/${ID_ORG_CASA_DIGITAL}/microfluxosPublicados/exp-videos-casa-digital`)
      .delete()
      .catch(() => {});
    await banco
      .doc(`organizacoes/${ID_ORG_CASA_DIGITAL}/configuracaoPagina/rascunho`)
      .set(configuracaoPagina, { merge: true });
    await banco.doc(`paginasPublicadas/${ID_ORG_CASA_DIGITAL}`).set(paginaPublicada, { merge: true });

    for (const experiencia of experiencias) {
      await banco
        .doc(`organizacoes/${ID_ORG_CASA_DIGITAL}/microfluxos/${experiencia.id}`)
        .set(experiencia, { merge: true });
      await banco
        .doc(`paginasPublicadas/${ID_ORG_CASA_DIGITAL}/microfluxosPublicados/${experiencia.id}`)
        .set(experiencia, { merge: true });
    }

    for (const servico of servicos) {
      await banco
        .doc(`organizacoes/${ID_ORG_CASA_DIGITAL}/servicos/${servico.id}`)
        .set(servico, { merge: true });
      await banco
        .doc(`paginasPublicadas/${ID_ORG_CASA_DIGITAL}/servicosPublicados/${servico.id}`)
        .set(servico, { merge: true });
    }

    console.log(
      `Provisionado com sucesso: ${organizacao.nome} (${ID_ORG_CASA_DIGITAL} / ${SLUG_CASA_DIGITAL}) com ${servicos.length} serviços, ${experiencias.length} experiências e ${Object.keys(agenda.datasAbertas).length} dias de agenda abertos.`,
    );
  } finally {
    await deleteApp(app);
  }
}

provisionarCasaDigital().catch((erro) => {
  console.error("Erro ao provisionar Casa Digital:", erro);
  process.exit(1);
});

