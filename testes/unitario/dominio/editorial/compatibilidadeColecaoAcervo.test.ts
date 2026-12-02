import { describe, expect, it } from "vitest";
import {
  criarRascunhoConfiguracaoPaginaPadrao,
  converterRascunhoParaConteudoPublicado,
} from "@/dominio/entidades/rascunhoConfiguracaoPagina";
import { esquemaRascunhoConfiguracaoPagina } from "@/validacoes/esquemaRascunhoPagina";
import { esquemaConteudoPaginaPublicada } from "@/validacoes/esquemaPaginaPublicada";
import { esquemaDefinicaoMicrofluxo } from "@/validacoes/esquemasMicrofluxo";
import {
  resolverAcoesVitrineComMicrofluxos,
  type ItemAcaoHome,
} from "@/dominio/entidades/paginaPublicada";
import { criarMicrofluxoPadraoParaTestes } from "../../../fixtures/geradoresMicrofluxoTeste";

const modos = [undefined, "modal_gaveta", "carrossel", "grade_2_colunas"] as const;
const configuracaoCtaAcervo = {
  tipoAcao: "microfluxo",
  microfluxoId: "simulacao-existente",
  rotuloBotao: "Simular este item",
} as const;

describe("Compatibilidade das configurações de coleção", () => {
  it.each(modos)("preserva a ação antiga ao validar rascunho e página publicada: %s", (modo) => {
    const acao: ItemAcaoHome = {
      id: "acao-antiga",
      rotulo: "Produtos cadastrados",
      tipoDestino: "secao_produtos",
      destino: "#produtos",
      configuracaoCtaAcervo,
      ...(modo ? { modoExibicaoColecao: modo } : {}),
    };
    const rascunho = criarRascunhoConfiguracaoPaginaPadrao({
      organizacaoId: "org-teste",
      nomeOrganizacao: "Cliente existente",
    });
    const salvo = esquemaRascunhoConfiguracaoPagina.parse({ ...rascunho, acoesPrincipais: [acao] });
    expect(salvo.acoesPrincipais[0]).toEqual(acao);
    const publicado = esquemaConteudoPaginaPublicada.parse(
      converterRascunhoParaConteudoPublicado(salvo, {
        identificadorPublico: "cliente-existente",
        versaoPublicada: 1,
        publicadoEmIso: "2026-12-01T12:00:00Z",
      }),
    );
    expect(publicado.acoesPrincipais[0]).toEqual(acao);
    if (!modo) expect(publicado.acoesPrincipais[0]).not.toHaveProperty("modoExibicaoColecao");
  });

  it.each(modos)("preserva o modo e CTA de experiências já criadas: %s", (modo) => {
    const fluxo = {
      ...criarMicrofluxoPadraoParaTestes({
        organizacaoId: "org-teste",
        nomeOrganizacao: "Cliente",
        modelo: "catalogo",
      }),
      tipoAcao: "secao_servicos",
      configuracaoCtaAcervo,
      ...(modo ? { modoExibicaoColecao: modo } : {}),
    };
    const validado = esquemaDefinicaoMicrofluxo.parse(fluxo);
    const acao = resolverAcoesVitrineComMicrofluxos([], [validado])[0]!;
    expect(acao.modoExibicaoColecao).toBe(modo);
    expect(acao.configuracaoCtaAcervo).toEqual(configuracaoCtaAcervo);
    if (!modo) expect(validado).not.toHaveProperty("modoExibicaoColecao");
  });
});
