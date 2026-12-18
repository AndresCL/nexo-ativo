import { describe, expect, it, vi } from "vitest";
import type { Firestore } from "firebase-admin/firestore";
import {
  agruparMetricasPorPais,
  consolidarMetricasGeograficas,
  normalizarChaveGeografica,
  type ResolvedorGeolocalizacaoIp,
} from "@/dominio/analytics/tiposMetricasGeograficas";
import { ehUserAgentBot } from "../../../funcoes-telemetria/src/analytics/filtroBotsTelemetria";
import { extrairIpConfiavelRequisicao } from "../../../funcoes-telemetria/src/analytics/resolvedorGeoIpMmdb";
import { executarRegistroEventoAgregadoAnonimo } from "../../../funcoes-telemetria/src/analytics/registrarEventoAgregadoAnonimo";

function criarMockFirestore() {
  const gravacoes: Array<{ caminho: string; dados: Record<string, unknown> }> = [];
  const criarDoc = (caminho: string) => ({
    set: vi.fn(async (dados: Record<string, unknown>) => {
      gravacoes.push({ caminho, dados });
    }),
    collection: (sub: string) => ({
      doc: (id: string) => criarDoc(`${caminho}/${sub}/${id}`),
    }),
  });
  const banco = {
    collection: (nome: string) => ({
      doc: (id: string) => criarDoc(`${nome}/${id}`),
    }),
  } as unknown as Firestore;

  return { banco, gravacoes };
}

describe("Telemetria geográfica e isolamento GeoIP", () => {
  it("normaliza chaves geográficas removendo acentos, caracteres proibidos e palavras reservadas", () => {
    expect(normalizarChaveGeografica("BR_SP_São Paulo")).toBe("br_sp_sao_paulo");
    expect(normalizarChaveGeografica("a.b/c#d$e[f]")).toBe("a_b_c_d_e_f");
    expect(normalizarChaveGeografica("__proto__")).toBe("proto");
    expect(normalizarChaveGeografica("constructor")).toBe("desconhecido");
  });

  it("consolida países e cidades corretamente com percentuais ordenados", () => {
    const resumo = consolidarMetricasGeograficas([
      {
        dataIso: "2026-12-15",
        totalSessoesComLocalizacao: 3,
        porPais: {
          br: { codigo: "BR", nome: "Brasil", sessoesUnicas: 2 },
          pt: { codigo: "PT", nome: "Portugal", sessoesUnicas: 1 },
        },
        porCidade: {
          br_sp_sao_paulo: { nome: "São Paulo", regiao: "SP", paisCodigo: "BR", sessoesUnicas: 2 },
          pt_lisboa: { nome: "Lisboa", paisCodigo: "PT", sessoesUnicas: 1 },
        },
      },
      {
        dataIso: "2026-12-16",
        totalSessoesComLocalizacao: 1,
        porPais: {
          br: { codigo: "BR", nome: "Brasil", sessoesUnicas: 1 },
        },
        porCidade: {
          br_sp_sao_paulo: { nome: "São Paulo", regiao: "SP", paisCodigo: "BR", sessoesUnicas: 1 },
        },
      },
    ]);

    expect(resumo.totalSessoesComLocalizacao).toBe(4);
    expect(resumo.paises[0]).toMatchObject({ rotulo: "Brasil", sessoesUnicas: 3, percentual: 75 });
    expect(resumo.cidades[0]).toMatchObject({
      rotulo: "São Paulo",
      subtitulo: "SP • BR",
      sessoesUnicas: 3,
      percentual: 75,
    });

    const agrupado = agruparMetricasPorPais(resumo);
    expect(agrupado).toHaveLength(2);
    expect(agrupado[0]).toMatchObject({
      paisCodigo: "BR",
      paisNome: "Brasil",
      sessoesUnicas: 3,
      totalCidades: 1,
    });
    expect(agrupado[0]?.cidades[0]?.rotulo).toBe("São Paulo");
  });

  it("filtra bots conhecidos e preserva navegadores reais", () => {
    expect(ehUserAgentBot("Mozilla/5.0 (compatible; Googlebot/2.1; +http://www.google.com/bot.html)")).toBe(true);
    expect(ehUserAgentBot("facebookexternalhit/1.1")).toBe(true);
    expect(ehUserAgentBot("Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X)")).toBe(false);
  });

  it("extrai apenas IPs públicos válidos e ignora privados/loopback ou x-forwarded-for forjado", () => {
    expect(extrairIpConfiavelRequisicao({ ip: "127.0.0.1" })).toBeNull();
    expect(extrairIpConfiavelRequisicao({ ip: "192.168.1.10" })).toBeNull();
    expect(extrairIpConfiavelRequisicao({ ip: "177.12.34.56" })).toBe("177.12.34.56");
    expect(extrairIpConfiavelRequisicao({ ip: "2804:14d:1234::1" })).toBe("2804:14d:1234::1");
    expect(
      extrairIpConfiavelRequisicao({
        ip: "127.0.0.1",
        headers: { "x-forwarded-for": "8.8.8.8, 177.12.34.56, 10.0.0.1" },
      }),
    ).toBe("177.12.34.56");
  });

  it("registra localização apenas na 1ª visualização da sessão e nunca persiste o IP", async () => {
    const { banco, gravacoes } = criarMockFirestore();
    const resolvedor: ResolvedorGeolocalizacaoIp = {
      resolverPorIp: vi.fn(async () => ({
        paisCodigo: "BR",
        paisNome: "Brasil",
        regiao: "SP",
        cidade: "São Paulo",
      })),
    };

    // 1ª visualização: deve resolver e gravar em metricasGeograficasDiarias
    await executarRegistroEventoAgregadoAnonimo(
      banco,
      {
        organizacaoId: "org_teste",
        tipoEvento: "visualizacao_vitrine",
        primeiraVisualizacaoSessao: true,
      },
      { ipCliente: "177.12.34.56", resolvedorGeoIp: resolvedor },
    );

    expect(resolvedor.resolverPorIp).toHaveBeenCalledTimes(1);
    const gravacaoGeo = gravacoes.find((g) => g.caminho.includes("metricasGeograficasDiarias"));
    expect(gravacaoGeo).toBeDefined();
    expect(JSON.stringify(gravacoes)).not.toContain("177.12.34.56");

    // F5 (primeiraVisualizacaoSessao: false): não deve chamar GeoIP novamente
    await executarRegistroEventoAgregadoAnonimo(
      banco,
      {
        organizacaoId: "org_teste",
        tipoEvento: "visualizacao_vitrine",
        primeiraVisualizacaoSessao: false,
      },
      { ipCliente: "177.12.34.56", resolvedorGeoIp: resolvedor },
    );

    expect(resolvedor.resolverPorIp).toHaveBeenCalledTimes(1);
  });

  it("mantém telemetria principal funcionando se o resolvedor GeoIP falhar (fail-open)", async () => {
    const { banco, gravacoes } = criarMockFirestore();
    const resolvedorComFalha: ResolvedorGeolocalizacaoIp = {
      resolverPorIp: vi.fn(async () => {
        throw new Error("MMDB indisponível");
      }),
    };

    const resultado = await executarRegistroEventoAgregadoAnonimo(
      banco,
      {
        organizacaoId: "org_teste",
        tipoEvento: "visualizacao_vitrine",
        primeiraVisualizacaoSessao: true,
      },
      { ipCliente: "177.12.34.56", resolvedorGeoIp: resolvedorComFalha },
    );

    expect(resultado.registrado).toBe(true);
    expect(gravacoes.some((g) => g.caminho.includes("metricasDiarias"))).toBe(true);
    expect(gravacoes.some((g) => g.caminho.includes("metricasGeograficasDiarias"))).toBe(false);
  });
});

