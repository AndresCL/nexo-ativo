import { loadEnvConfig } from "@next/env";
import { deleteApp, initializeApp } from "firebase-admin/app";
import { getFirestore } from "firebase-admin/firestore";
import {
  ID_ORG_ODONTO_CABO_FRIO,
  SLUG_ODONTO_CABO_FRIO,
  criarConfiguracaoAgendaOdontoCaboFrio,
  criarConfiguracaoPaginaOdontoCaboFrio,
  criarDadosOrganizacaoOdontoCaboFrio,
  criarExperienciaAgendaOdontoCaboFrio,
  criarIdentificadorPublicoOdontoCaboFrio,
  criarPaginaPublicadaOdontoCaboFrio,
  criarServicosPrincipaisOdontoCaboFrio,
} from "./modelos/odontoCompanyCaboFrio";

async function provisionarOdontoCompanyCaboFrio() {
  loadEnvConfig(process.cwd());
  process.env.FIRESTORE_EMULATOR_HOST = "127.0.0.1:8080";

  const app = initializeApp({ projectId: "demo-fluxo" }, "provisionar-odonto-cabo-frio");

  try {
    const banco = getFirestore(app);
    const agoraIso = new Date().toISOString();

    const organizacao = criarDadosOrganizacaoOdontoCaboFrio(agoraIso);
    const identificador = criarIdentificadorPublicoOdontoCaboFrio(agoraIso);
    const servicos = criarServicosPrincipaisOdontoCaboFrio(agoraIso);
    const agenda = criarConfiguracaoAgendaOdontoCaboFrio(agoraIso);
    const configuracaoPagina = criarConfiguracaoPaginaOdontoCaboFrio(agoraIso);
    const paginaPublicada = criarPaginaPublicadaOdontoCaboFrio(agoraIso);
    const experienciaAgenda = criarExperienciaAgendaOdontoCaboFrio(agoraIso);

    await banco.doc(`organizacoes/${ID_ORG_ODONTO_CABO_FRIO}`).set(organizacao, { merge: true });
    await banco
      .doc(`identificadoresPublicos/${SLUG_ODONTO_CABO_FRIO}`)
      .set(identificador, { merge: true });
    await banco
      .doc(`organizacoes/${ID_ORG_ODONTO_CABO_FRIO}/configuracoes/agenda`)
      .set(agenda, { merge: true });
    await banco
      .doc(`organizacoes/${ID_ORG_ODONTO_CABO_FRIO}/configuracaoPagina/rascunho`)
      .set(configuracaoPagina, { merge: true });
    await banco
      .doc(`paginasPublicadas/${ID_ORG_ODONTO_CABO_FRIO}`)
      .set(paginaPublicada, { merge: true });
    await banco
      .doc(`organizacoes/${ID_ORG_ODONTO_CABO_FRIO}/microfluxos/${experienciaAgenda.id}`)
      .set(experienciaAgenda, { merge: true });
    await banco
      .doc(`paginasPublicadas/${ID_ORG_ODONTO_CABO_FRIO}/microfluxosPublicados/${experienciaAgenda.id}`)
      .set(experienciaAgenda, { merge: true });

    for (const servico of servicos) {
      await banco
        .doc(`organizacoes/${ID_ORG_ODONTO_CABO_FRIO}/servicos/${servico.id}`)
        .set(servico, { merge: true });
      await banco
        .doc(`paginasPublicadas/${ID_ORG_ODONTO_CABO_FRIO}/servicosPublicados/${servico.id}`)
        .set(servico, { merge: true });
    }

    console.log(
      `Provisionado com sucesso: ${organizacao.nome} (${ID_ORG_ODONTO_CABO_FRIO} / ${SLUG_ODONTO_CABO_FRIO}) com ${servicos.length} serviços e ${Object.keys(agenda.datasAbertas).length} dias de agenda abertos.`,
    );
  } finally {
    await deleteApp(app);
  }
}

provisionarOdontoCompanyCaboFrio().catch((erro) => {
  console.error("Erro ao provisionar OdontoCompany Cabo Frio:", erro);
  process.exit(1);
});

