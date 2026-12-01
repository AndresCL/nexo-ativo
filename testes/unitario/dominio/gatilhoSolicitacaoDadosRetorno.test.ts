import { describe, expect, it } from "vitest";
import {
  criarEtapaDadosRetorno,
  ehEtapaDadosRetorno,
  resolverContatoEtapasLivres,
} from "@/dominio/microfluxos/composicaoEtapaLivre";
import {
  avancarEtapaExecucaoMicrofluxo,
  criarEstadoExecucaoMicrofluxo,
  atualizarRespostasExecucaoMicrofluxo,
} from "@/dominio/microfluxos/motorExecucaoMicrofluxo";
import { avaliarIntegridadeGrafoMicrofluxo } from "@/dominio/microfluxos/validadorGrafoMicrofluxo";
import { descreverTipoCardEtapa } from "@/componentes/painel/microfluxos/estruturaEditorFluxo";
import { criarMicrofluxoPadraoParaTestes } from "../../fixtures/geradoresMicrofluxoTeste";
import type { EtapaMicrofluxo } from "@/dominio/microfluxos/tiposMicrofluxo";
const retorno = criarEtapaDadosRetorno("retorno");
const base = criarMicrofluxoPadraoParaTestes({
  organizacaoId: "org-teste",
  nomeOrganizacao: "Teste",
  modelo: "catalogo",
});
const respostas = {
  opcoesUnicasPorEtapa: {},
  opcoesMultiplasPorEtapa: {},
  textosCurtosPorEtapa: {},
  camposDinamicosPorEtapa: {
    retorno: { nomeCompleto: "Ana Souza", telefoneOuWhatsapp: "11999999999" },
  },
};
describe("Somente o modelo Dados para retorno gera solicitação", () => {
  it("campos avulsos com finalidade, rótulo ou tipo de contato não viram solicitação", () => {
    const livre: EtapaMicrofluxo = { ...retorno, modeloOrigem: undefined };
    expect(ehEtapaDadosRetorno(livre)).toBe(false);
    expect(resolverContatoEtapasLivres([livre], respostas)).toBeUndefined();
    expect(descreverTipoCardEtapa(livre).tipo).toBe("Formulário");
    expect(ehEtapaDadosRetorno({ ...livre, modeloOrigem: "formulario_dinamico" })).toBe(false);
  });
  it("nome e telefone vêm das finalidades explícitas do modelo", () => {
    expect(resolverContatoEtapasLivres([retorno], respostas)).toMatchObject({
      nomeCompleto: "Ana Souza",
      telefoneOuWhatsapp: "11999999999",
    });
    const semFinalidades: EtapaMicrofluxo = {
      ...retorno,
      blocos: retorno.blocos!.map((b) =>
        b.tipo === "campo" ? { ...b, finalidade: undefined } : b,
      ),
    };
    expect(resolverContatoEtapasLivres([semFinalidades], respostas)).toBeUndefined();
  });
  it("um percurso que não passou por Dados para retorno termina sem contato para envio", () => {
    const livre: EtapaMicrofluxo = {
      ...retorno,
      id: "livre",
      modeloOrigem: undefined,
      finalizacaoExplicita: true,
    };
    const fluxo = { ...base, etapaInicialId: "livre", etapas: [livre, retorno] };
    let estado = criarEstadoExecucaoMicrofluxo(fluxo);
    estado = atualizarRespostasExecucaoMicrofluxo(estado, {
      camposDinamicosPorEtapa: {
        livre: { nomeCompleto: "Ana Souza", telefoneOuWhatsapp: "11999999999" },
        ...respostas.camposDinamicosPorEtapa,
      },
    });
    const final = avancarEtapaExecucaoMicrofluxo(estado);
    expect(final.concluido).toBe(true);
    expect(final.respostas.contatoVisitante).toBeUndefined();
  });
  it("permite publicar etapa comum sem obrigar a coleta de contato", () => {
    const livre: EtapaMicrofluxo = {
      id: "texto",
      tipoEtapa: "etapa_livre",
      titulo: "Conteúdo",
      obrigatoria: false,
      finalizacaoExplicita: true,
      blocos: [{ id: "texto", tipo: "texto", texto: "Informação" }],
    };
    expect(
      avaliarIntegridadeGrafoMicrofluxo({ ...base, etapaInicialId: livre.id, etapas: [livre] }),
    ).toEqual([]);
  });
  it("preserva etapas antigas de contato como Dados para retorno", () => {
    expect(ehEtapaDadosRetorno({ tipoEtapa: "coleta_contato" })).toBe(true);
    expect(ehEtapaDadosRetorno(retorno)).toBe(true);
  });
});
