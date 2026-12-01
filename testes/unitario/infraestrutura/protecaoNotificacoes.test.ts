import { describe, expect, it, vi } from "vitest";
import { criarBancoNotificacoes } from "../../fixtures/bancoNotificacoes";
import { POLITICA_GLOBAL, POLITICA_ORGANIZACAO } from "@/dominio/notificacoes/politicaProtecao";
import {
  escopoProtecao,
  identificarOrigemSubmissao,
  limitarSubmissoes,
  reservarCotaWhatsapp,
  salvarControleProtecao,
} from "@/infraestrutura/notificacoes/protecaoAbusoServidor";
import { protegerSubmissaoPublica } from "../../../funcoes/src/seguranca/protegerSubmissaoPublica";
import { processarItemWhatsapp } from "../../../funcoes/src/whatsapp/filaWhatsapp";
import type { UsuarioAutenticado } from "@/dominio/entidades/autenticacaoEOrganizacao";

const agora = Date.parse("2026-11-15T12:10:00Z");
const escopo = escopoProtecao("org-a");
const base = (cotas = { hora: 2, dia: 3, mes: 4 }) => ({
  [`politicasNotificacoes/${escopo}`]: {
    politica: { ...POLITICA_ORGANIZACAO, cotasWhatsapp: cotas },
  },
});

describe("Cotas transacionais e alertas de WhatsApp", () => {
  it("concorrência não ultrapassa a cota e emite alertas deduplicados", async () => {
    const { banco, documentos } = criarBancoNotificacoes(base());
    const resultados = await Promise.all(
      Array.from({ length: 10 }, () => reservarCotaWhatsapp(banco, "org-a", agora)),
    );
    expect(resultados.filter((r) => r.permitido)).toHaveLength(2);
    const alertas = [...documentos].filter(([p]) => p.startsWith("alertasNotificacoes/"));
    expect(alertas.filter(([, a]) => a.codigo === "COTA_WHATSAPP_HORA")).toHaveLength(1);
    expect(alertas.some(([, a]) => a.codigo === "CONSUMO_80_PERCENTO_HORA")).toBe(true);
  });
  it("aplica a cota global somando organizações distintas", async () => {
    const { banco } = criarBancoNotificacoes({
      "politicasNotificacoes/global": {
        politica: { ...POLITICA_GLOBAL, cotasWhatsapp: { hora: 1, dia: 10, mes: 100 } },
      },
    });
    expect((await reservarCotaWhatsapp(banco, "org-a", agora)).permitido).toBe(true);
    expect((await reservarCotaWhatsapp(banco, "org-b", agora)).permitido).toBe(false);
  });
  it("mudar de hora não zera o dia e mudar de dia não zera o mês", async () => {
    const { banco } = criarBancoNotificacoes(base({ hora: 1, dia: 2, mes: 3 }));
    expect((await reservarCotaWhatsapp(banco, "org-a", agora)).permitido).toBe(true);
    expect((await reservarCotaWhatsapp(banco, "org-a", agora + 3600000)).permitido).toBe(true);
    expect((await reservarCotaWhatsapp(banco, "org-a", agora + 7200000)).permitido).toBe(false);
    expect((await reservarCotaWhatsapp(banco, "org-a", agora + 86400000)).permitido).toBe(true);
    expect((await reservarCotaWhatsapp(banco, "org-a", agora + 2 * 86400000)).permitido).toBe(
      false,
    );
    expect(
      (await reservarCotaWhatsapp(banco, "org-a", Date.parse("2026-12-01T12:00:00Z"))).permitido,
    ).toBe(true);
  });
  it("cota zero bloqueia e configuração corrompida não libera envios", async () => {
    const { banco, documentos } = criarBancoNotificacoes(base({ hora: 0, dia: 3, mes: 4 }));
    expect((await reservarCotaWhatsapp(banco, "org-a", agora)).permitido).toBe(false);
    documentos.set(`politicasNotificacoes/${escopo}`, { politica: { cotasWhatsapp: "ilimitado" } });
    await expect(reservarCotaWhatsapp(banco, "org-a", agora)).rejects.toThrow();
  });
  it("suspensão global ou individual bloqueia sem consumir cota", async () => {
    for (const alvo of ["global", escopo]) {
      const { banco, documentos } = criarBancoNotificacoes({
        [`suspensoesNotificacoes/${alvo}`]: { suspenso: true },
      });
      expect((await reservarCotaWhatsapp(banco, "org-a", agora)).permitido).toBe(false);
      expect([...documentos.keys()].some((p) => p.startsWith("consumoProtecao"))).toBe(false);
    }
  });
  it("worker preserva lead, bloqueia aviso e não chama provedor ao esgotar cota", async () => {
    const { banco, documentos } = criarBancoNotificacoes({
      ...base({ hora: 0, dia: 0, mes: 0 }),
      "organizacoes/org-a": { situacao: "ativa" },
      "organizacoes/org-a/configuracoes/whatsapp": {
        organizacaoId: "org-a",
        habilitado: true,
        destinatarios: ["+5522999990000"],
        destinatariosAutorizados: true,
      },
      "organizacoes/org-a/solicitacoes/lead": { id: "lead" },
      "filaNotificacoesWhatsapp/aviso": {
        organizacaoId: "org-a",
        solicitacaoId: "lead",
        destinatario: "+5522999990000",
        estado: "pendente",
        tentativas: 0,
        expiraEmMs: agora + 86400000,
        proximaTentativaEmMs: 0,
      },
    });
    const enviar = vi.fn();
    await processarItemWhatsapp(banco, "aviso", { enviar }, agora);
    expect(enviar).not.toHaveBeenCalled();
    expect(documentos.get("filaNotificacoesWhatsapp/aviso")?.estado).toBe("bloqueada");
    expect(documentos.get("organizacoes/org-a/solicitacoes/lead")).toEqual({ id: "lead" });
  });
});

describe("Limitação de submissões e controle da plataforma", () => {
  it("uma origem não contorna seu limite trocando a organização, sem suspender clientes", async () => {
    const { banco, documentos } = criarBancoNotificacoes();
    for (let i = 0; i < 5; i++)
      expect(await limitarSubmissoes(banco, `org-${i}`, "origem", agora)).toBe(true);
    expect(await limitarSubmissoes(banco, "org-nova", "origem", agora)).toBe(false);
    expect([...documentos.keys()].some((p) => p.startsWith("suspensoes"))).toBe(false);
  });
  it("pico de origens diferentes suspende o WhatsApp da organização e registra alerta", async () => {
    const { banco, documentos } = criarBancoNotificacoes({
      [`politicasNotificacoes/${escopo}`]: {
        politica: { ...POLITICA_ORGANIZACAO, submissoesPorMinuto: 2 },
      },
    });
    expect(await limitarSubmissoes(banco, "org-a", "origem-1", agora)).toBe(true);
    expect(await limitarSubmissoes(banco, "org-a", "origem-2", agora)).toBe(true);
    expect(await limitarSubmissoes(banco, "org-a", "origem-3", agora)).toBe(false);
    expect(documentos.get(`suspensoesNotificacoes/${escopo}`)?.suspenso).toBe(true);
    expect((await reservarCotaWhatsapp(banco, "org-a", agora)).permitido).toBe(false);
    // Submissões voltam na próxima janela; a suspensão de envio permanece para revisão.
    expect(await limitarSubmissoes(banco, "org-a", "origem-4", agora + 60000)).toBe(true);
    expect(
      [...documentos].some(
        ([p, d]) => p.startsWith("alertasNotificacoes/") && d.codigo === "SUSPENSAO_VOLUME_ANORMAL",
      ),
    ).toBe(true);
  });
  it("hash de origem exige segredo, muda por dia e não contém IP", () => {
    const segredo = "x".repeat(32);
    const origem = identificarOrigemSubmissao("192.0.2.1", segredo, agora);
    expect(origem).toMatch(/^[a-f0-9]{64}$/);
    expect(origem).not.toBe(identificarOrigemSubmissao("192.0.2.1", segredo, agora + 86400000));
    expect(() => identificarOrigemSubmissao("192.0.2.1", "curto")).toThrow();
  });
  it("somente fundador altera limites ou libera suspensão, com auditoria e sem zerar consumo", async () => {
    const { banco, documentos } = criarBancoNotificacoes({ "organizacoes/org-a": { id: "org-a" } });
    const usuario: UsuarioAutenticado = {
      uid: "u",
      email: null,
      nomeExibicao: null,
      fotoUrl: null,
      emailVerificado: true,
      provedoresConectados: [],
    };
    const entrada = {
      organizacaoId: "org-a",
      politica: POLITICA_ORGANIZACAO,
      suspenso: false,
      justificativa: "Revisão do tráfego concluída",
    };
    await expect(salvarControleProtecao(banco, usuario, entrada)).rejects.toThrow();
    await reservarCotaWhatsapp(banco, "org-a", agora);
    await salvarControleProtecao(banco, { ...usuario, papelPlataforma: "fundador" }, entrada);
    expect([...documentos.keys()].some((p) => p.startsWith("registrosAuditoria/"))).toBe(true);
    expect(
      [...documentos.values()]
        .filter((d) => d.canal === "whatsapp")
        .every((d) => d.quantidade === 1),
    ).toBe(true);
  });
});

describe("Verificação antibot antes do registro público", () => {
  const dados = {
    organizacaoId: "org-a",
    identificadorPublicoOrganizacao: "empresa-a",
    microfluxoId: "form",
    tituloExperiencia: "Contato",
    versaoMicrofluxo: 1,
    nomeVisitante: "Pessoa",
    telefoneOuWhatsapp: "22999990000",
    respostasRegistradas: [],
  };
  const requisicao = (entrada = dados) =>
    ({
      data: entrada,
      rawRequest: { ip: "192.0.2.1", rawBody: Buffer.from("{}") },
    }) as unknown as Parameters<typeof protegerSubmissaoPublica>[1];
  const segredo = "s".repeat(32);
  it("aceita formulário publicado ativo e recusa fluxo inexistente/desativado", async () => {
    const { banco, documentos } = criarBancoNotificacoes({
      "paginasPublicadas/org-a": {
        publicado: true,
        paginaAtiva: true,
        identificadorPublico: "empresa-a",
      },
      "paginasPublicadas/org-a/microfluxosPublicados/form": {
        ativo: true,
        etapas: [{ tipoEtapa: "coleta_contato" }],
      },
    });
    await expect(protegerSubmissaoPublica(banco, requisicao(), segredo)).resolves.toBeUndefined();
    documentos.set("paginasPublicadas/org-a/microfluxosPublicados/form", { ativo: false });
    await expect(protegerSubmissaoPublica(banco, requisicao(), segredo)).rejects.toMatchObject({
      code: "failed-precondition",
    });
    expect(JSON.stringify([...documentos.values()])).not.toContain("192.0.2.1");
  });
  it("recusa criação direta de solicitação para um fluxo sem Dados para retorno", async () => {
    const { banco } = criarBancoNotificacoes({
      "paginasPublicadas/org-a": {
        publicado: true,
        paginaAtiva: true,
        identificadorPublico: "empresa-a",
      },
      "paginasPublicadas/org-a/microfluxosPublicados/form": {
        ativo: true,
        etapas: [{ tipoEtapa: "etapa_livre", titulo: "WhatsApp", blocos: [] }],
      },
    });
    await expect(protegerSubmissaoPublica(banco, requisicao(), segredo)).rejects.toMatchObject({
      code: "failed-precondition",
    });
  });
});
