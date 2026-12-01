import { describe, expect, it, vi } from "vitest";
import { criarBancoNotificacoes } from "../../fixtures/bancoNotificacoes";
import {
  criarResumoDireitosPlanoInicial,
  type UsuarioAutenticado,
} from "@/dominio/entidades/autenticacaoEOrganizacao";
import { criarConfiguracaoAgendaPadrao } from "@/dominio/agenda/tiposAgenda";
import { esquemaConfiguracaoWhatsapp } from "@/dominio/notificacoes/tiposNotificacoes";
import { POLITICA_ORGANIZACAO } from "@/dominio/notificacoes/politicaProtecao";
import { escopoProtecao } from "@/infraestrutura/notificacoes/protecaoAbusoServidor";
import { localizarAgendamentoAutorizado } from "@/infraestrutura/painel/leitorAgendamentoDiretoServidor";
import { executarRegistroAgendamentoVisitante } from "../../../funcoes/src/casos-de-uso/registrarAgendamentoVisitanteTransacional";
import { processarItemWhatsapp } from "../../../funcoes/src/whatsapp/filaWhatsapp";
import { AdaptadorWhatsappCloudApi } from "../../../funcoes/src/whatsapp/adaptadorWhatsapp";
import { protegerSubmissaoAgendamento } from "../../../funcoes/src/seguranca/protegerSubmissaoPublica";

const agora = new Date("2030-05-20T12:00:00.000Z");
const payload = {
  organizacaoId: "org-agenda",
  identificadorPublicoOrganizacao: "empresa-teste",
  microfluxoId: "agenda-publicada",
  tituloExperiencia: "Título recebido do visitante",
  dataIso: "2030-05-22",
  horarioInicio: "09:00",
  nomeVisitante: "Pessoa Teste",
  emailVisitante: "pessoa@example.com",
  telefoneOuWhatsapp: "11999990000",
  observacoesVisitante: "Observação privada",
};
const configuracao = {
  organizacaoId: "org-agenda",
  habilitado: false,
  notificarAgendamentos: true,
  destinatarios: ["+5522999990000"],
  destinatariosAutorizados: true,
  incluirNomeFormulario: false,
};
const usuario: UsuarioAutenticado = {
  uid: "dono",
  email: "dono@example.com",
  emailVerificado: true,
};
function base(whatsapp: Record<string, unknown> = configuracao) {
  return criarBancoNotificacoes({
    "organizacoes/org-agenda": {
      id: "org-agenda",
      nome: "Empresa Teste",
      situacao: "ativa",
      resumoDireitosPlano: criarResumoDireitosPlanoInicial(),
    },
    "organizacoes/org-agenda/membros/dono": {
      usuarioId: "dono",
      organizacaoId: "org-agenda",
      situacao: "ativo",
      papel: "proprietario",
    },
    "paginasPublicadas/org-agenda": { publicado: true, paginaAtiva: true },
    "organizacoes/org-agenda/configuracoes/whatsapp": whatsapp,
    "organizacoes/org-agenda/configuracoes/agenda": {
      ...criarConfiguracaoAgendaPadrao("org-agenda"),
      datasAbertas: { "2030-05-22": [{ inicio: "09:00", fim: "12:00" }] },
    },
  });
}
const email = () => ({
  enviarEmailIdempotente: vi.fn().mockResolvedValue({
    enviado: true,
    idProvedor: "email-teste",
    chaveIdempotencia: "email-teste",
    modoSimulado: false,
  }),
});
const filas = (d: Map<string, Record<string, unknown>>) =>
  [...d].filter(([k]) => k.startsWith("filaNotificacoesWhatsapp/"));

describe("Novos agendamentos e fila WhatsApp", () => {
  it("mantém configurações antigas desligadas para a Agenda", async () => {
    const { notificarAgendamentos: _, ...antiga } = configuracao;
    const { banco, documentos } = base({ ...antiga, habilitado: true });
    const resultado = await executarRegistroAgendamentoVisitante(banco, payload, email(), agora);
    expect(documentos.has(`organizacoes/org-agenda/agendamentos/${resultado.agendamentoId}`)).toBe(
      true,
    );
    expect(filas(documentos)).toHaveLength(0);
    expect([...documentos.keys()].filter((k) => k.startsWith("linksAgendamentos/"))).toHaveLength(
      0,
    );
  });

  it("grava reserva, link e aviso juntos, sem duplicar e independentemente dos formulários", async () => {
    const { banco, documentos } = base();
    const provedorEmail = email();
    const resultado = await executarRegistroAgendamentoVisitante(
      banco,
      payload,
      provedorEmail,
      agora,
    );
    const duplicado = await executarRegistroAgendamentoVisitante(
      banco,
      payload,
      provedorEmail,
      agora,
    );
    expect(duplicado.duplicadaIdempotente).toBe(true);
    expect(filas(documentos)).toHaveLength(1);
    const aviso = filas(documentos)[0]![1];
    expect(aviso).toMatchObject({
      tipo: "agendamento",
      agendamentoId: resultado.agendamentoId,
      destinatario: configuracao.destinatarios[0],
      tentativas: 0,
    });
    expect(documentos.get(`linksAgendamentos/${aviso.token}`)).toMatchObject({
      organizacaoId: "org-agenda",
      agendamentoId: resultado.agendamentoId,
    });
    expect(aviso).not.toHaveProperty("emailVisitante");
    expect(aviso).not.toHaveProperty("observacoesVisitante");
    expect(provedorEmail.enviarEmailIdempotente).toHaveBeenCalledTimes(1);
  });

  it("reservas concorrentes no mesmo horário deixam uma reserva e um aviso", async () => {
    const { banco, documentos } = base();
    const resultados = await Promise.allSettled([
      executarRegistroAgendamentoVisitante(banco, payload, email(), agora),
      executarRegistroAgendamentoVisitante(
        banco,
        { ...payload, emailVisitante: "outro@example.com" },
        email(),
        agora,
      ),
    ]);
    expect(resultados.filter((r) => r.status === "fulfilled")).toHaveLength(1);
    expect(filas(documentos)).toHaveLength(1);
    expect([...documentos.keys()].filter((k) => k.startsWith("linksAgendamentos/"))).toHaveLength(
      1,
    );
  });

  it("não desfaz reserva nem aviso quando o e-mail falha", async () => {
    const { banco, documentos } = base();
    const resultado = await executarRegistroAgendamentoVisitante(
      banco,
      payload,
      {
        enviarEmailIdempotente: vi.fn().mockRejectedValue(new Error("Provedor indisponível")),
      },
      agora,
    );
    expect(resultado.emailConfirmacaoEnviado).toBe(false);
    expect(filas(documentos)).toHaveLength(1);
    expect(documentos.has(`organizacoes/org-agenda/agendamentos/${resultado.agendamentoId}`)).toBe(
      true,
    );
  });

  it("compartilha cotas e preserva a segunda reserva ao bloquear seu aviso", async () => {
    const { banco, documentos } = base();
    documentos.set(`politicasNotificacoes/${escopoProtecao("org-agenda")}`, {
      politica: { ...POLITICA_ORGANIZACAO, cotasWhatsapp: { hora: 1, dia: 1, mes: 1 } },
    });
    await executarRegistroAgendamentoVisitante(banco, payload, email(), agora);
    const segundo = await executarRegistroAgendamentoVisitante(
      banco,
      { ...payload, horarioInicio: "10:00" },
      email(),
      agora,
    );
    const enviar = vi.fn().mockResolvedValue("wamid.agenda");
    const entradas = filas(documentos);
    await Promise.all([
      processarItemWhatsapp(banco, entradas[0]![0].split("/")[1]!, { enviar }, agora.getTime()),
      processarItemWhatsapp(banco, entradas[0]![0].split("/")[1]!, { enviar }, agora.getTime()),
    ]);
    await processarItemWhatsapp(banco, entradas[1]![0].split("/")[1]!, { enviar }, agora.getTime());
    expect(enviar).toHaveBeenCalledTimes(1);
    expect(enviar.mock.calls[0]![0]).toMatchObject({
      tipo: "agendamento",
      empresa: "Empresa Teste",
      dataIso: payload.dataIso,
      horarioInicio: "09:00",
    });
    expect(enviar.mock.calls[0]![0]).not.toHaveProperty("nomeVisitante");
    expect(enviar.mock.calls[0]![0]).not.toHaveProperty("formulario");
    expect(documentos.get(entradas[1]![0])?.estado).toBe("bloqueada");
    expect(documentos.has(`organizacoes/org-agenda/agendamentos/${segundo.agendamentoId}`)).toBe(
      true,
    );
  });

  it.each(["cancelado", "canal-desativado", "destinatario-removido"])(
    "cancela aviso pendente: %s",
    async (motivo) => {
      const { banco, documentos } = base();
      const resultado = await executarRegistroAgendamentoVisitante(banco, payload, email(), agora);
      if (motivo === "cancelado") {
        const k = `organizacoes/org-agenda/agendamentos/${resultado.agendamentoId}`;
        documentos.set(k, { ...documentos.get(k), situacao: "cancelado" });
      } else
        documentos.set("organizacoes/org-agenda/configuracoes/whatsapp", {
          ...configuracao,
          ...(motivo === "canal-desativado"
            ? { notificarAgendamentos: false }
            : { destinatarios: [] }),
        });
      const enviar = vi.fn();
      const [caminho] = filas(documentos)[0]!;
      await processarItemWhatsapp(banco, caminho.split("/")[1]!, { enviar }, agora.getTime());
      expect(enviar).not.toHaveBeenCalled();
      expect(documentos.get(caminho)?.estado).toBe("cancelada");
    },
  );

  it("exige autorização de destinatário mesmo com avisos de formulários desligados", () => {
    expect(
      esquemaConfiguracaoWhatsapp.safeParse({ ...configuracao, destinatariosAutorizados: false })
        .success,
    ).toBe(false);
  });

  it("o token não dá acesso a outra organização, e revogação de membro tem efeito imediato", async () => {
    const { banco, documentos } = base();
    await executarRegistroAgendamentoVisitante(banco, payload, email(), agora);
    const token = String(filas(documentos)[0]![1].token);
    expect(
      (await localizarAgendamentoAutorizado(banco, usuario, token))?.agendamento.nomeVisitante,
    ).toBe(payload.nomeVisitante);
    expect(
      await localizarAgendamentoAutorizado(banco, { ...usuario, uid: "intruso" }, token),
    ).toBeNull();
    documentos.set("organizacoes/org-agenda/membros/dono", {
      situacao: "inativo",
      papel: "proprietario",
    });
    expect(await localizarAgendamentoAutorizado(banco, usuario, token)).toBeNull();
  });
});

describe("Template específico de Agenda", () => {
  const aviso = {
    tipo: "agendamento" as const,
    empresa: "Empresa Teste",
    dataIso: "2030-05-22",
    horarioInicio: "09:00",
    token: "3f7ad4c9-c891-4866-9f4a-02aa0c91a01e",
    destinatario: "+5522999990000",
  };
  const provedor = (fetch: typeof globalThis.fetch, id = "789") =>
    new AdaptadorWhatsappCloudApi({
      token: "token-teste",
      remetenteId: "123",
      versao: "v27.0",
      templateId: "456",
      templateAgendamentoId: id,
      fetch,
    });
  it("usa o novo modelo, parâmetros nomeados e botão UUID sem dados do visitante", async () => {
    const fetch = vi
      .fn()
      .mockResolvedValueOnce(
        new Response(
          JSON.stringify({
            status: "APPROVED",
            category: "UTILITY",
            name: "nexo_novo_agendamento",
            language: "pt_BR",
          }),
        ),
      )
      .mockResolvedValueOnce(new Response(JSON.stringify({ messages: [{ id: "wamid.agenda" }] })));
    expect(await provedor(fetch).enviar(aviso)).toBe("wamid.agenda");
    expect(fetch.mock.calls[0]![0]).toContain("/789?");
    const corpo = JSON.parse(fetch.mock.calls[1]![1].body);
    expect(corpo.template.name).toBe("nexo_novo_agendamento");
    expect(corpo.template.components[1].parameters).toEqual([
      { type: "text", parameter_name: "data", text: "22/05/2030" },
      { type: "text", parameter_name: "horario", text: "09:00" },
    ]);
    expect(corpo.template.components[2].parameters[0].text).toBe(aviso.token);
  });
  it.each([
    { status: "PENDING", category: "UTILITY" },
    { status: "APPROVED", category: "MARKETING" },
  ])("não envia modelo inadequado: %j", async (estado) => {
    const fetch = vi.fn().mockResolvedValue(new Response(JSON.stringify(estado)));
    await expect(provedor(fetch).enviar(aviso)).rejects.toMatchObject({
      codigo: "TEMPLATE_NAO_APROVADO_COMO_UTILITY",
    });
    expect(fetch).toHaveBeenCalledTimes(1);
  });
  it("sem ID do novo template não usa o template de formulários", async () => {
    const fetch = vi.fn();
    await expect(provedor(fetch, "").enviar(aviso)).rejects.toMatchObject({
      codigo: "TEMPLATE_NAO_CONFIGURADO",
    });
    expect(fetch).not.toHaveBeenCalled();
  });
  it("recusa ID de outro template mesmo que esteja aprovado como Utility", async () => {
    const fetch = vi.fn().mockResolvedValue(
      new Response(
        JSON.stringify({
          status: "APPROVED",
          category: "UTILITY",
          name: "nexo_nova_solicitacao",
          language: "pt_BR",
        }),
      ),
    );
    await expect(provedor(fetch).enviar(aviso)).rejects.toMatchObject({
      codigo: "TEMPLATE_AGENDAMENTO_INCORRETO",
    });
    expect(fetch).toHaveBeenCalledTimes(1);
  });
});

describe("Proteção de submissões da Agenda", () => {
  it("limita por origem e recusa o excesso sem depender apenas do honeypot", async () => {
    const { banco } = base();
    const req = {
      data: payload,
      rawRequest: { ip: "192.0.2.1", rawBody: Buffer.from(JSON.stringify(payload)) },
    } as Parameters<typeof protegerSubmissaoAgendamento>[1];
    const segredo = "segredo-exclusivo-teste".repeat(2);
    for (let i = 0; i < 5; i++) await protegerSubmissaoAgendamento(banco, req, segredo);
    await expect(protegerSubmissaoAgendamento(banco, req, segredo)).rejects.toMatchObject({
      code: "resource-exhausted",
    });
  });
});
