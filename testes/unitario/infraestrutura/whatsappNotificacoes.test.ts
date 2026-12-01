import { createHmac } from "node:crypto";
import { describe, expect, it, vi } from "vitest";
import { criarBancoNotificacoes } from "../../fixtures/bancoNotificacoes";
import {
  criarResumoDireitosPlanoInicial,
  type UsuarioAutenticado,
} from "@/dominio/entidades/autenticacaoEOrganizacao";
import {
  caminhoSolicitacaoDireta,
  normalizarDestinoPainel,
} from "@/dominio/notificacoes/linksSolicitacao";
import { estadoAposWebhook } from "@/dominio/notificacoes/tiposNotificacoes";
import { localizarSolicitacaoAutorizada } from "@/infraestrutura/painel/leitorSolicitacaoDiretaServidor";
import { salvarNotificacoesOrganizacao } from "@/infraestrutura/painel/configuracaoNotificacoesServidor";
import { executarRegistroSolicitacaoVisitante } from "../../../funcoes/src/casos-de-uso/registrarSolicitacaoVisitanteTransacional";
import {
  AdaptadorWhatsappCloudApi,
  ErroEnvioWhatsapp,
} from "../../../funcoes/src/whatsapp/adaptadorWhatsapp";
import {
  chaveFilaWhatsapp,
  processarItemWhatsapp,
} from "../../../funcoes/src/whatsapp/filaWhatsapp";
import {
  processarStatusWhatsapp,
  validarAssinaturaWhatsapp,
} from "../../../funcoes/src/whatsapp/webhookWhatsapp";

const token = "3f7ad4c9-c891-4866-9f4a-02aa0c91a01e";
const usuario: UsuarioAutenticado = {
  uid: "dono",
  email: "login@empresa.com",
  nomeExibicao: "Dono",
  fotoUrl: null,
  emailVerificado: true,
  provedoresConectados: [],
};
const organizacao = {
  id: "org-a",
  nome: "Empresa A",
  situacao: "ativa",
  resumoDireitosPlano: criarResumoDireitosPlanoInicial(),
};
const configuracao = {
  organizacaoId: "org-a",
  habilitado: true,
  destinatarios: ["+5522999990000"],
  destinatariosAutorizados: true,
  incluirNomeFormulario: false,
};
const membro = {
  organizacaoId: "org-a",
  usuarioId: "dono",
  papel: "proprietario",
  situacao: "ativo",
};
function base() {
  return {
    "organizacoes/org-a": organizacao,
    "organizacoes/org-a/membros/dono": membro,
    "organizacoes/org-a/configuracoes/whatsapp": configuracao,
  };
}
function criarFila() {
  const id = chaveFilaWhatsapp(token, configuracao.destinatarios[0]!);
  const dados = {
    organizacaoId: "org-a",
    solicitacaoId: "lead-a",
    token,
    destinatario: configuracao.destinatarios[0],
    estado: "pendente",
    tentativas: 0,
    criadoEmIso: new Date().toISOString(),
    atualizadoEmIso: new Date().toISOString(),
    expiraEmMs: Date.now() + 86_400_000,
    proximaTentativaEmMs: 0,
  };
  const banco = criarBancoNotificacoes({
    ...base(),
    "organizacoes/org-a/solicitacoes/lead-a": {
      id: "lead-a",
      microfluxoId: "form-a",
      tituloExperiencia: "Dado sensível forjado pelo visitante",
    },
    [`filaNotificacoesWhatsapp/${id}`]: dados,
  });
  return { ...banco, id, caminho: `filaNotificacoesWhatsapp/${id}` };
}

describe("Links de solicitação e isolamento", () => {
  it.each([
    "https://malicioso.com",
    "//malicioso.com",
    "/painel.evil",
    "/painel/../api",
    "/painel/%2f%2fmalicioso",
    "/painel\\malicioso",
    "/painel\nabc",
  ])("recusa retorno inseguro %s", (destino) => {
    expect(normalizarDestinoPainel(destino)).toBe("/painel");
  });
  it("preserva somente o destino interno e não expõe o telefone no link", () => {
    expect(normalizarDestinoPainel(caminhoSolicitacaoDireta(token))).toBe(
      `/painel/solicitacoes/${token}`,
    );
    expect(() => caminhoSolicitacaoDireta("sol-5522999990000")).toThrow();
  });
  it("o conhecimento do token não autoriza outro usuário e revogação tem efeito imediato", async () => {
    const { banco, documentos } = criarBancoNotificacoes({
      ...base(),
      [`linksSolicitacoes/${token}`]: { organizacaoId: "org-a", solicitacaoId: "lead-a" },
    });
    expect(await localizarSolicitacaoAutorizada(banco, usuario, token)).toEqual({
      organizacaoId: "org-a",
      solicitacaoId: "lead-a",
    });
    expect(
      await localizarSolicitacaoAutorizada(banco, { ...usuario, uid: "outra-org" }, token),
    ).toBeNull();
    documentos.set("organizacoes/org-a/membros/dono", { ...membro, situacao: "inativo" });
    expect(await localizarSolicitacaoAutorizada(banco, usuario, token)).toBeNull();
  });
});

describe("Configuração de notificações", () => {
  const entrada = {
    organizacaoId: "org-a",
    whatsapp: configuracao,
    email: {
      organizacaoId: "org-a",
      notificarEquipeNovasSolicitacoes: true,
      emailsDestinatariosEquipe: ["comercial@empresa.com"],
      enviarConfirmacaoVisitante: false,
      atualizadoEmIso: new Date().toISOString(),
    },
  };
  it("salva destinatários distintos do login, remove Reply-To e não permite configurar outra organização", async () => {
    const { banco, documentos } = criarBancoNotificacoes({
      ...base(),
      "organizacoes/org-a/configuracoes/email": { emailRespostaOpcional: "antigo@empresa.com" },
    });
    await salvarNotificacoesOrganizacao(banco, usuario, entrada);
    const email = documentos.get("organizacoes/org-a/configuracoes/email");
    expect(email?.emailsDestinatariosEquipe).toEqual(["comercial@empresa.com"]);
    expect(email).not.toHaveProperty("emailRespostaOpcional");
    await expect(
      salvarNotificacoesOrganizacao(banco, { ...usuario, uid: "intruso" }, entrada),
    ).rejects.toThrow();
    await expect(
      salvarNotificacoesOrganizacao(banco, usuario, { ...entrada, organizacaoId: "org-b" }),
    ).rejects.toThrow();
  });
  it("não ativa WhatsApp sem autorização explícita dos destinatários", async () => {
    const { banco } = criarBancoNotificacoes(base());
    await expect(
      salvarNotificacoesOrganizacao(banco, usuario, {
        ...entrada,
        whatsapp: { ...configuracao, destinatariosAutorizados: false },
      }),
    ).rejects.toThrow();
  });
  it("recusa múltiplos e-mails da equipe, mesmo com o alerta desativado", async () => {
    const { banco } = criarBancoNotificacoes(base());
    for (const ativo of [true, false]) {
      await expect(salvarNotificacoesOrganizacao(banco, usuario, {
        ...entrada,
        email: { ...entrada.email, notificarEquipeNovasSolicitacoes: ativo,
          emailsDestinatariosEquipe: ["a@empresa.com", "b@empresa.com"] },
      })).rejects.toThrow();
    }
  });
  it("recusa múltiplos destinatários no backend, mesmo com o canal desativado", async () => {
    const { banco, documentos } = criarBancoNotificacoes(base());
    for (const habilitado of [true, false]) {
      await expect(
        salvarNotificacoesOrganizacao(banco, usuario, {
          ...entrada,
          whatsapp: {
            ...configuracao,
            habilitado,
            destinatarios: ["+5522999990000", "+5522999991111"],
          },
        }),
      ).rejects.toThrow();
    }
    expect(documentos.get("organizacoes/org-a/configuracoes/whatsapp")).toEqual(configuracao);
  });
});

describe("Registro de lead e fila durável", () => {
  it("grava lead, link opaco e aviso juntos, sem duplicar na repetição da submissão", async () => {
    const { banco, documentos } = criarBancoNotificacoes(base());
    const payload = {
      organizacaoId: "org-a",
      identificadorPublicoOrganizacao: "empresa-a",
      microfluxoId: "form-a",
      tituloExperiencia: "Solicitar contato",
      versaoMicrofluxo: 1,
      nomeVisitante: "Pessoa Visitante",
      telefoneOuWhatsapp: "22999998888",
      respostasRegistradas: [],
      chaveIdempotencia: "sol-22999998888",
    };
    const email = { enviarEmailIdempotente: vi.fn() };
    await executarRegistroSolicitacaoVisitante(banco, payload, email);
    const segunda = await executarRegistroSolicitacaoVisitante(banco, payload, email);
    expect(segunda.duplicadaIdempotente).toBe(true);
    const filas = [...documentos].filter(([path]) => path.startsWith("filaNotificacoesWhatsapp/"));
    expect(filas).toHaveLength(1);
    const aviso = filas[0]![1];
    expect(aviso.token).not.toContain("22999998888");
    expect(aviso).not.toHaveProperty("nomeVisitante");
    expect(aviso).not.toHaveProperty("respostasRegistradas");
    expect(documentos.has(`linksSolicitacoes/${aviso.token}`)).toBe(true);
    const enviar = vi.fn().mockResolvedValue("wamid.integracao");
    const envioId = filas[0]![0].split("/")[1]!;
    await processarItemWhatsapp(banco, envioId, { enviar });
    expect(enviar).toHaveBeenCalledTimes(1);
    const linkRecebido = enviar.mock.calls[0]![0].token;
    const alvo = await localizarSolicitacaoAutorizada(banco, usuario, linkRecebido);
    expect(alvo?.solicitacaoId).toBe(payload.chaveIdempotencia);
    expect(
      documentos.get(`organizacoes/org-a/solicitacoes/${alvo?.solicitacaoId}`)?.nomeVisitante,
    ).toBe("Pessoa Visitante");
    expect(
      await localizarSolicitacaoAutorizada(banco, { ...usuario, uid: "intruso" }, linkRecebido),
    ).toBeNull();
  });
  it("dois workers concorrentes e eventos repetidos produzem somente um envio", async () => {
    const { banco, documentos, id, caminho } = criarFila();
    const enviar = vi.fn().mockResolvedValue("wamid.exemplo");
    await Promise.all([
      processarItemWhatsapp(banco, id, { enviar }),
      processarItemWhatsapp(banco, id, { enviar }),
    ]);
    await processarItemWhatsapp(banco, id, { enviar });
    expect(enviar).toHaveBeenCalledTimes(1);
    expect(enviar.mock.calls[0]![0].formulario).toBe("Formulário da vitrine");
    expect(documentos.get(caminho)?.estado).toBe("aceita");
  });
  it("retenta rejeição temporária conhecida, mas não repete POST de resultado incerto", async () => {
    const { banco, documentos, id, caminho } = criarFila();
    const enviar = vi
      .fn()
      .mockRejectedValueOnce(new ErroEnvioWhatsapp("META_HTTP_429", true))
      .mockResolvedValue("wamid.exemplo");
    const agora = Date.now();
    await processarItemWhatsapp(banco, id, { enviar }, agora);
    expect(documentos.get(caminho)?.estado).toBe("pendente");
    await processarItemWhatsapp(banco, id, { enviar }, agora + 61_000);
    expect(enviar).toHaveBeenCalledTimes(2);
    const outra = criarFila();
    const ambiguo = vi
      .fn()
      .mockRejectedValue(new ErroEnvioWhatsapp("RESULTADO_ENVIO_DESCONHECIDO", false, true));
    await processarItemWhatsapp(outra.banco, outra.id, { enviar: ambiguo });
    await processarItemWhatsapp(outra.banco, outra.id, { enviar: ambiguo }, agora + 200_000);
    expect(ambiguo).toHaveBeenCalledTimes(1);
    expect(outra.documentos.get(outra.caminho)?.estado).toBe("incerto");
  });
  it("cancela um aviso pendente se o destinatário for removido", async () => {
    const { banco, documentos, id, caminho } = criarFila();
    documentos.set("organizacoes/org-a/configuracoes/whatsapp", {
      ...configuracao,
      habilitado: false,
    });
    const enviar = vi.fn();
    await processarItemWhatsapp(banco, id, { enviar });
    expect(enviar).not.toHaveBeenCalled();
    expect(documentos.get(caminho)?.estado).toBe("cancelada");
  });
  it("bloqueia envios de uma configuração antiga com múltiplos destinatários", async () => {
    const { banco, documentos, id, caminho } = criarFila();
    documentos.set("organizacoes/org-a/configuracoes/whatsapp", {
      ...configuracao,
      destinatarios: ["+5522999990000", "+5522999991111"],
    });
    const enviar = vi.fn();
    await processarItemWhatsapp(banco, id, { enviar });
    expect(enviar).not.toHaveBeenCalled();
    expect(documentos.get(caminho)?.estado).toBe("cancelada");
  });
});

describe("Provedor Meta e webhook", () => {
  const aviso = {
    empresa: "Empresa A",
    formulario: "Solicitar orçamento",
    token,
    destinatario: "+5522999990000",
  };
  function provedor(requisitar: typeof fetch) {
    return new AdaptadorWhatsappCloudApi({
      token: "segredo-teste",
      remetenteId: "123",
      versao: "v27.0",
      templateId: "456",
      fetch: requisitar,
    });
  }
  it("envia parâmetros nomeados e um CTA sem dados do lead", async () => {
    const requisitar = vi
      .fn()
      .mockResolvedValueOnce(
        new Response(JSON.stringify({ status: "APPROVED", category: "UTILITY" })),
      )
      .mockResolvedValueOnce(new Response(JSON.stringify({ messages: [{ id: "wamid.teste" }] })));
    expect(await provedor(requisitar).enviar(aviso)).toBe("wamid.teste");
    const corpo = JSON.parse(requisitar.mock.calls[1]![1].body);
    expect(corpo.template.components[0].parameters[0]).toMatchObject({
      parameter_name: "empresa",
      text: "Empresa A",
    });
    expect(corpo.template.components[2].parameters[0].text).toBe(token);
    expect(JSON.stringify(corpo)).not.toContain("nomeVisitante");
  });
  it.each(["PENDING", "REJECTED"])("não envia template %s", async (status) => {
    const requisitar = vi
      .fn()
      .mockResolvedValue(new Response(JSON.stringify({ status, category: "UTILITY" })));
    await expect(provedor(requisitar).enviar(aviso)).rejects.toMatchObject({
      codigo: "TEMPLATE_NAO_APROVADO_COMO_UTILITY",
    });
    expect(requisitar).toHaveBeenCalledTimes(1);
  });
  it("não aceita reclassificação para marketing silenciosamente", async () => {
    const requisitar = vi
      .fn()
      .mockResolvedValue(
        new Response(JSON.stringify({ status: "APPROVED", category: "MARKETING" })),
      );
    await expect(provedor(requisitar).enviar(aviso)).rejects.toThrow();
    expect(requisitar).toHaveBeenCalledTimes(1);
  });
  it("timeout após POST tem resultado incerto", async () => {
    const requisitar = vi
      .fn()
      .mockResolvedValueOnce(
        new Response(JSON.stringify({ status: "APPROVED", category: "UTILITY" })),
      )
      .mockRejectedValueOnce(new Error("timeout"));
    await expect(provedor(requisitar).enviar(aviso)).rejects.toMatchObject({
      resultadoIncerto: true,
      podeTentarNovamente: false,
    });
  });
  it("valida assinatura no corpo original e rejeita adulteração", () => {
    const corpo = Buffer.from('{"entry":[]}');
    const assinatura = `sha256=${createHmac("sha256", "segredo").update(corpo).digest("hex")}`;
    expect(validarAssinaturaWhatsapp(corpo, assinatura, "segredo")).toBe(true);
    expect(validarAssinaturaWhatsapp(Buffer.from("alterado"), assinatura, "segredo")).toBe(false);
    expect(validarAssinaturaWhatsapp(corpo, undefined, "segredo")).toBe(false);
  });
  it("confirma entrega sem armazenar o payload pessoal e sem regredir com evento antigo", async () => {
    const { banco, documentos, caminho } = criarFila();
    documentos.set(caminho, {
      ...documentos.get(caminho),
      estado: "aceita",
      mensagemId: "wamid.teste",
    });
    const payload = (status: string, timestamp: string) => ({
      object: "whatsapp_business_account",
      entry: [
        {
          changes: [
            {
              value: {
                metadata: { phone_number_id: "123" },
                contacts: [{ nome: "Dado pessoal não persistido" }],
                statuses: [{ id: "wamid.teste", status, timestamp }],
              },
            },
          ],
        },
      ],
    });
    await processarStatusWhatsapp(banco, payload("delivered", "100"), "123");
    await processarStatusWhatsapp(banco, payload("sent", "99"), "123");
    expect(documentos.get(caminho)?.estado).toBe("entregue");
    expect(JSON.stringify([...documentos])).not.toContain("Dado pessoal não persistido");
    expect(estadoAposWebhook("lida", "sent")).toBe("lida");
  });
});
