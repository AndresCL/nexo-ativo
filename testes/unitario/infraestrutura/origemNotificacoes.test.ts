import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { origemNotificacoesPermitida } from "@/infraestrutura/notificacoes/origemNotificacoesServidor";
import { PUT } from "@/app/api/notificacoes/route";
import { obterSessaoAutenticadaServidor } from "@/infraestrutura/firebase/sessaoServidor";
import { salvarNotificacoesOrganizacao } from "@/infraestrutura/painel/configuracaoNotificacoesServidor";

vi.mock("@/infraestrutura/firebase/sessaoServidor", () => ({
  obterSessaoAutenticadaServidor: vi.fn(),
}));
vi.mock("@/infraestrutura/firebase/adminFirebase", () => ({
  obterServicosAdminFirebase: () => ({ bancoDadosAdmin: {} }),
}));
vi.mock("@/infraestrutura/painel/configuracaoNotificacoesServidor", () => ({
  salvarNotificacoesOrganizacao: vi.fn(),
}));

function requisicao(origem?: string, extras: Record<string, string> = {}, url = "http://localhost:8080/api/notificacoes") {
  return new Request(url, {
    method: "PUT",
    headers: { "Content-Type": "application/json", ...(origem ? { origin: origem } : {}), ...extras },
    body: JSON.stringify({ organizacaoId: "org-a" }),
  });
}

beforeEach(() => {
  vi.stubEnv("NODE_ENV", "production");
  vi.stubEnv("NEXT_PUBLIC_URL_BASE_PUBLICA", "https://nexoativo.com.br");
});
afterEach(() => vi.unstubAllEnvs());

describe("Origem de notificações atrás do proxy do App Hosting", () => {
  it.each([
    "https://nexoativo.com.br",
    "https://www.nexoativo.com.br",
    "https://nexo-ativo--nexo-ativo.us-east4.hosted.app",
  ])("aceita a origem pública %s mesmo com URL interna", (origem) => {
    expect(origemNotificacoesPermitida(requisicao(origem))).toBe(true);
  });

  it.each([undefined, "null", "https://site-externo.com", "https://nexoativo.com.br.site-externo.com", "http://localhost:8080"])(
    "recusa a origem %s mesmo com cabeçalhos encaminhados forjados", (origem) => {
      expect(origemNotificacoesPermitida(requisicao(origem, {
        "x-forwarded-host": "nexoativo.com.br", "x-forwarded-proto": "https",
      }))).toBe(false);
    },
  );

  it("aceita localhost apenas no desenvolvimento e com a mesma porta", () => {
    vi.stubEnv("NODE_ENV", "development");
    expect(origemNotificacoesPermitida(requisicao("http://localhost:8080"))).toBe(true);
    expect(origemNotificacoesPermitida(requisicao("http://localhost:3000"))).toBe(false);
  });

  it("permite salvar com sessão na origem pública atrás do proxy", async () => {
    vi.mocked(obterSessaoAutenticadaServidor).mockResolvedValue({
      uid: "usuario-a", email: "usuario@exemplo.com", emailVerificado: true, papelPlataforma: "usuario",
    });
    vi.mocked(salvarNotificacoesOrganizacao).mockResolvedValue(undefined);
    const resposta = await PUT(requisicao("https://nexoativo.com.br"));
    expect(resposta.status).toBe(200);
    expect(salvarNotificacoesOrganizacao).toHaveBeenCalledOnce();
  });

  it("continua exigindo sessão para uma origem pública válida", async () => {
    vi.mocked(obterSessaoAutenticadaServidor).mockResolvedValue(null);
    expect((await PUT(requisicao("https://nexoativo.com.br"))).status).toBe(401);
    expect(salvarNotificacoesOrganizacao).not.toHaveBeenCalled();
  });

  it("recusa origem externa antes de autenticar ou gravar", async () => {
    expect((await PUT(requisicao("https://site-externo.com"))).status).toBe(403);
    expect(obterSessaoAutenticadaServidor).not.toHaveBeenCalled();
    expect(salvarNotificacoesOrganizacao).not.toHaveBeenCalled();
  });
});
