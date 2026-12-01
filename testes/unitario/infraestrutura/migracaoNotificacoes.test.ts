import { describe, expect, it } from "vitest";
import { criarBancoNotificacoes } from "../../fixtures/bancoNotificacoes";
import {
  migrarNotificacoesOrganizacao,
  migrarPoliticaGlobalNotificacoes,
  aplicarMigracaoNotificacoesAtomica,
  executarMigracaoNotificacoesCli,
} from "../../../scripts/migrarNotificacoesOrganizacoes";
import { escopoProtecao } from "@/infraestrutura/notificacoes/protecaoAbusoServidor";

describe("Migração segura de notificações", () => {
  const organizacoes = {
    "organizacoes/pago": {
      resumoDireitosPlano: {
        planoCodigo: "pro",
        situacaoAssinatura: "ativa",
        origemAssinatura: "gateway",
      },
    },
    "organizacoes/cadastro": {
      resumoDireitosPlano: {
        planoCodigo: "avaliacao_inicial",
        situacaoAssinatura: "pendente_contratacao",
      },
    },
  };
  it("simulação relata lacunas sem escrever nem considerar assinatura como prova de pagamento", async () => {
    const { banco, documentos } = criarBancoNotificacoes(organizacoes);
    const antes = JSON.stringify([...documentos]);
    const pago = await migrarNotificacoesOrganizacao(banco, "pago");
    const cadastro = await migrarNotificacoesOrganizacao(banco, "cadastro");
    await migrarPoliticaGlobalNotificacoes(banco);
    expect(pago.criar).toHaveLength(3);
    expect(pago.assinatura.situacao).toBe("ativa");
    expect(cadastro.assinatura.situacao).toBe("pendente_contratacao");
    expect(pago.revisar.join(" ")).toContain("nao comprova quitacao");
    expect(JSON.stringify([...documentos])).toBe(antes);
  });
  it("execução é idempotente e deixa ambos os clientes sem ativação automática", async () => {
    const { banco, documentos } = criarBancoNotificacoes(organizacoes);
    expect((await migrarPoliticaGlobalNotificacoes(banco, true)).documentosCriados).toBe(1);
    for (const org of ["pago", "cadastro"]) {
      expect((await migrarNotificacoesOrganizacao(banco, org, true)).documentosCriados).toBe(3);
      const depois = JSON.stringify([...documentos]);
      expect((await migrarNotificacoesOrganizacao(banco, org, true)).documentosCriados).toBe(0);
      expect(JSON.stringify([...documentos])).toBe(depois);
      expect(
        documentos.get(`organizacoes/${org}/configuracoes/email`)?.emailsDestinatariosEquipe,
      ).toEqual([]);
      expect(documentos.get(`organizacoes/${org}/configuracoes/whatsapp`)?.habilitado).toBe(false);
      expect(documentos.has(`suspensoesNotificacoes/${escopoProtecao(org)}`)).toBe(false);
      expect(documentos.get(`organizacoes/${org}`)).toEqual(
        organizacoes[`organizacoes/${org}` as keyof typeof organizacoes],
      );
    }
    expect(documentos.has("suspensoesNotificacoes/global")).toBe(false);
  });
  it("preserva configurações e suspensão existentes, sinalizando dados inválidos sem corrigir por suposição", async () => {
    const whatsapp = { habilitado: true, destinatarios: ["+5522999990000", "+5522999991111"] };
    const email = {
      emailsDestinatariosEquipe: ["comercial@empresa.com"],
      emailRespostaOpcional: "resposta@empresa.com",
    };
    const { banco, documentos } = criarBancoNotificacoes({
      ...organizacoes,
      "organizacoes/pago/configuracoes/email": email,
      "organizacoes/pago/configuracoes/whatsapp": whatsapp,
      [`suspensoesNotificacoes/${escopoProtecao("pago")}`]: { suspenso: false },
    });
    const resultado = await migrarNotificacoesOrganizacao(banco, "pago");
    const antes = JSON.stringify([...documentos]);
    await expect(migrarNotificacoesOrganizacao(banco, "pago", true)).rejects.toThrow();
    expect(JSON.stringify([...documentos])).toBe(antes);
    expect(resultado.revisar.join(" ")).toContain("escolher um");
    expect(documentos.get("organizacoes/pago/configuracoes/email")).toEqual(email);
    expect(documentos.get("organizacoes/pago/configuracoes/whatsapp")).toEqual(whatsapp);
    expect(documentos.get(`suspensoesNotificacoes/${escopoProtecao("pago")}`)).toEqual({
      suspenso: false,
    });
  });
  it("reexecuções concorrentes não sobrescrevem os mesmos documentos", async () => {
    const { banco } = criarBancoNotificacoes(organizacoes);
    const resultados = await Promise.all([
      migrarNotificacoesOrganizacao(banco, "pago", true),
      migrarNotificacoesOrganizacao(banco, "pago", true),
    ]);
    expect(resultados.reduce((total, r) => total + r.documentosCriados, 0)).toBe(3);
  });
  it("uma configuração inválida cancela a migração inteira, inclusive os documentos globais", async () => {
    const { banco, documentos } = criarBancoNotificacoes({
      ...organizacoes,
      "organizacoes/cadastro/configuracoes/email": {
        emailsDestinatariosEquipe: ["a@x.com", "b@x.com"],
      },
    });
    const antes = JSON.stringify([...documentos]);
    await expect(aplicarMigracaoNotificacoesAtomica(banco, ["pago", "cadastro"])).rejects.toThrow();
    expect(JSON.stringify([...documentos])).toBe(antes);
  });
  it("preserva árvore existente, canais ativos, suspensões e contadores sem criar fila", async () => {
    const whatsapp = {
      organizacaoId: "pago",
      habilitado: true,
      destinatarios: ["+5522999990000"],
      destinatariosAutorizados: true,
      incluirNomeFormulario: false,
    };
    const email = {
      organizacaoId: "pago",
      notificarEquipeNovasSolicitacoes: true,
      emailsDestinatariosEquipe: ["a@x.com"],
      enviarConfirmacaoVisitante: true,
      atualizadoEmIso: new Date().toISOString(),
    };
    const inicial = {
      ...organizacoes,
      "organizacoes/pago/configuracoes/email": email,
      "organizacoes/pago/configuracoes/whatsapp": whatsapp,
      "organizacoes/pago/solicitacoes/antiga": { id: "antiga", nomeVisitante: "Pessoa" },
      "organizacoes/pago/membros/dono": { papel: "proprietario" },
      "paginasPublicadas/pago": { publicado: true },
      "assinaturas/a": { situacao: "ativa" },
      "cobrancas/c": { situacao: "recebida" },
      "consumoProtecaoNotificacoes/existente": { quantidade: 10 },
      "suspensoesNotificacoes/global": { suspenso: false },
      [`suspensoesNotificacoes/${escopoProtecao("pago")}`]: { suspenso: true },
    };
    const { banco, documentos } = criarBancoNotificacoes(inicial);
    expect(await aplicarMigracaoNotificacoesAtomica(banco, ["pago", "cadastro"])).toBe(5);
    for (const [path, dados] of Object.entries(inicial))
      expect(documentos.get(path)).toEqual(dados);
    expect(
      [...documentos.keys()].some((path) => path.startsWith("filaNotificacoesWhatsapp/")),
    ).toBe(false);
    expect(await aplicarMigracaoNotificacoesAtomica(banco, ["pago", "cadastro"])).toBe(0);
  });
  it("organização removida ou inexistente impede qualquer gravação", async () => {
    const { banco, documentos } = criarBancoNotificacoes(organizacoes);
    const antes = JSON.stringify([...documentos]);
    await expect(
      aplicarMigracaoNotificacoesAtomica(banco, ["pago", "inexistente"]),
    ).rejects.toThrow();
    expect(JSON.stringify([...documentos])).toBe(antes);
  });
  it("limite de tamanho da operação impede aplicação parcial de bases grandes", async () => {
    const { banco, documentos } = criarBancoNotificacoes();
    await expect(
      aplicarMigracaoNotificacoesAtomica(
        banco,
        Array.from({ length: 134 }, (_, i) => `org-${i}`),
      ),
    ).rejects.toThrow(/limite seguro/);
    expect(documentos.size).toBe(0);
  });
  it("argumento de organização inválido é recusado antes de conectar ao Firebase", async () => {
    const anterior = process.argv;
    process.argv = [
      "node",
      "cli",
      "--ambiente=producao",
      "--projeto=nexo-ativo",
      "--executar",
      "--organizacao=org/invalida",
    ];
    try {
      await expect(executarMigracaoNotificacoesCli()).rejects.toThrow(/organização inválido/);
    } finally {
      process.argv = anterior;
    }
  });
});
