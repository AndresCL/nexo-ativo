import { describe, expect, it, vi, beforeEach } from "vitest";
import {
  construirLinkPublico,
  filtrarExperienciasComLinkPublico,
} from "@/dominio/links/construtorLinksPublicos";
import { obterIdentificadorPublicoExperiencia } from "@/dominio/microfluxos/conclusaoMicrofluxo";
import { formatarRotuloQrCode } from "@/dominio/analytics/resumoQrCodeEOrigem";
import { obterOuDetectarOrigemSessao } from "@/infraestrutura/analytics/rastreadorSessaoOrigem";
import { executarRegistroEventoAgregadoAnonimo } from "../../funcoes-telemetria/src/analytics/registrarEventoAgregadoAnonimo";
import type { DefinicaoMicrofluxo } from "@/dominio/microfluxos/tiposMicrofluxo";

describe("construtorLinksPublicos", () => {
  it("monta links da vitrine para todas as origens", () => {
    const base = {
      baseOrigem: "https://nexoativo.com.br/",
      identificadorPublico: "studio-alfa",
      destino: { tipo: "vitrine" as const },
    };

    expect(construirLinkPublico({ ...base, origem: "direto" }).url).toBe(
      "https://nexoativo.com.br/studio-alfa",
    );
    expect(construirLinkPublico({ ...base, origem: "instagram" }).url).toBe(
      "https://nexoativo.com.br/studio-alfa?origem=instagram",
    );
    expect(construirLinkPublico({ ...base, origem: "whatsapp" }).url).toBe(
      "https://nexoativo.com.br/studio-alfa?origem=whatsapp",
    );
    expect(construirLinkPublico({ ...base, origem: "google" }).url).toBe(
      "https://nexoativo.com.br/studio-alfa?origem=google",
    );

    const qr = construirLinkPublico({ ...base, origem: "qrcode" });
    expect(qr.url).toBe(
      "https://nexoativo.com.br/studio-alfa?utm_source=qrcode&utm_content=vitrine",
    );
    expect(formatarRotuloQrCode(qr.utmContentQr)).toBe("Vitrine Principal (Home)");
  });

  it("monta links de perfil de profissional com origem e utm_content compatível", () => {
    const resultado = construirLinkPublico({
      baseOrigem: "https://nexoativo.com.br",
      identificadorPublico: "studio-alfa",
      destino: {
        tipo: "profissional",
        identificadorCartao: "joao-silva",
        nomeProfissional: "João Silva",
      },
      origem: "qrcode",
    });

    expect(resultado.url).toBe(
      "https://nexoativo.com.br/studio-alfa/equipe/joao-silva?utm_source=qrcode&utm_content=profissional_joao-silva",
    );
    expect(formatarRotuloQrCode(resultado.utmContentQr)).toBe("Profissional: joao-silva");
  });

  it("monta links de experiência usando a rota limpa /experiencias/{id} e utm_content fluxo_", () => {
    const ig = construirLinkPublico({
      baseOrigem: "https://nexoativo.com.br",
      identificadorPublico: "studio-alfa",
      destino: {
        tipo: "experiencia",
        experienciaId: "orcamento-rapido",
        tituloExperiencia: "Orçamento Rápido",
      },
      origem: "instagram",
    });

    const idPublicoEsperado = obterIdentificadorPublicoExperiencia("orcamento-rapido");

    expect(ig.url).toBe(
      `https://nexoativo.com.br/studio-alfa/experiencias/${idPublicoEsperado}?origem=instagram`,
    );

    const qr = construirLinkPublico({
      baseOrigem: "https://nexoativo.com.br",
      identificadorPublico: "studio-alfa",
      destino: {
        tipo: "experiencia",
        experienciaId: "orcamento-rapido",
        tituloExperiencia: "Orçamento Rápido",
      },
      origem: "qrcode",
    });

    expect(qr.url).toBe(
      `https://nexoativo.com.br/studio-alfa/experiencias/${idPublicoEsperado}?utm_source=qrcode&utm_content=fluxo_orcamento-rapido`,
    );
    expect(formatarRotuloQrCode(qr.utmContentQr)).toBe("Fluxo: orcamento-rapido");
  });

  it("filtra apenas experiências ativas de tipo microfluxo ou agenda", () => {
    const fluxos = [
      { id: "f1", ativo: true, tipoAcao: "microfluxo" },
      { id: "f2", ativo: true, tipoAcao: "agenda" },
      { id: "f3", ativo: false, tipoAcao: "microfluxo" },
      { id: "f4", ativo: true, tipoAcao: "url_externa" },
      { id: "f5", ativo: true },
    ] as unknown as DefinicaoMicrofluxo[];

    const filtrados = filtrarExperienciasComLinkPublico(fluxos);
    expect(filtrados.map((f) => f.id)).toEqual(["f1", "f2", "f5"]);
  });
});

describe("rastreadorSessaoOrigem - separação pontoEntrada e canalOrigem", () => {
  beforeEach(() => {
    window.sessionStorage.clear();
  });

  it("preserva origem=instagram em entrada via permalink de experiência", () => {
    window.history.replaceState({}, "", "/studio-alfa?origem=instagram#experiencia=e-orcamento");

    const atribuicao = obterOuDetectarOrigemSessao("org-1");
    expect(atribuicao.canalOrigem).toBe("instagram");
    expect(atribuicao.pontoEntrada).toBe("experiencia");
  });

  it("reconhece entrada de agenda (#agenda-...) como pontoEntrada experiencia", () => {
    window.history.replaceState({}, "", "/studio-alfa?origem=whatsapp#agenda-consulta-1");

    const atribuicao = obterOuDetectarOrigemSessao("org-1");
    expect(atribuicao.canalOrigem).toBe("whatsapp");
    expect(atribuicao.pontoEntrada).toBe("experiencia");
  });
});

describe("executarRegistroEventoAgregadoAnonimo - aberturasPermalink", () => {
  function criarMockFirestore() {
    const set = vi.fn().mockResolvedValue(undefined);
    const db = {
      collection: vi.fn().mockReturnValue({
        doc: vi.fn().mockReturnValue({
          collection: vi.fn().mockReturnValue({
            doc: vi.fn().mockReturnValue({ set }),
          }),
        }),
      }),
    };
    return { db: db as unknown as Parameters<typeof executarRegistroEventoAgregadoAnonimo>[0], set };
  }

  it("conta aberturasPermalink quando pontoEntrada é experiencia mesmo com canal instagram", async () => {
    const { db, set } = criarMockFirestore();

    await executarRegistroEventoAgregadoAnonimo(db, {
      organizacaoId: "org-1",
      tipoEvento: "abertura_microfluxo",
      canalOrigem: "instagram",
      pontoEntrada: "experiencia",
      microfluxoId: "fluxo-1",
      microfluxoTitulo: "Orçamento",
    });

    const payload = set.mock.calls[0]?.[0] as Record<string, Record<string, Record<string, unknown>>>;
    expect(payload.porMicrofluxo["fluxo-1"]?.aberturasPermalink).toBeDefined();
  });

  it("não infla aberturasPermalink quando pontoEntrada é vitrine mesmo em sessão iniciada por permalink", async () => {
    const { db, set } = criarMockFirestore();

    await executarRegistroEventoAgregadoAnonimo(db, {
      organizacaoId: "org-1",
      tipoEvento: "abertura_microfluxo",
      canalOrigem: "permalink",
      pontoEntrada: "vitrine",
      microfluxoId: "fluxo-2",
      microfluxoTitulo: "Outro Fluxo",
    });

    const payload = set.mock.calls[0]?.[0] as Record<string, Record<string, Record<string, unknown>>>;
    expect(payload.porMicrofluxo["fluxo-2"]?.aberturasPermalink).toBeUndefined();
  });
});
