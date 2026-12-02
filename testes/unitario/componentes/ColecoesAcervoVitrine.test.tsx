import { fireEvent, render, screen, within } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { ItemAcaoVitrine } from "@/componentes/editorial/ItemAcaoVitrine";
import { VitrinePublicaInterativa } from "@/componentes/editorial/VitrinePublicaInterativa";
import { BottomSheetDetalhesItemAcervo } from "@/componentes/editorial/acervo/BottomSheetDetalhesItemAcervo";
import { SecaoColecaoAcervoExperiencia } from "@/componentes/painel/experiencias/SecaoColecaoAcervoExperiencia";
import { ContextoAmbienteVitrine } from "@/componentes/editorial/contextoAmbienteVitrine";
import type { ProdutoCatalogo, ServicoOrganizacao } from "@/dominio/entidades/catalogoConteudo";
import type { ConteudoPaginaPublicada, ItemAcaoHome } from "@/dominio/entidades/paginaPublicada";
import { CATALOGO_DEMONSTRACOES_EDITORIAIS } from "../../fixtures/dadosExemploVitrine";
import { criarMicrofluxoPadraoParaTestes } from "../../fixtures/geradoresMicrofluxoTeste";

const produto: ProdutoCatalogo = {
  id: "produto-teste",
  organizacaoId: "org-teste",
  nome: "Produto de teste",
  resumo: "Descrição do produto",
  categoria: " Categoria original ",
  disponibilidade: "disponivel",
  especificacoesCurtas: ["Detalhe técnico"],
  precoCentavos: 12500,
  urlImagemPrincipal: "/produto.jpg",
  ordemExibicao: 0,
  ativo: true,
  atualizadoEmIso: "2026-12-01T12:00:00Z",
};
const servico: ServicoOrganizacao = {
  id: "servico-teste",
  organizacaoId: "org-teste",
  nome: "Serviço de teste",
  resumo: "Descrição do serviço",
  categoria: "Serviços",
  prazoOuDuracao: "30 minutos",
  precoBaseCentavos: 5000,
  ordemExibicao: 0,
  ativo: true,
  atualizadoEmIso: "2026-12-01T12:00:00Z",
};

function criarAcao(parcial: Partial<ItemAcaoHome> = {}): ItemAcaoHome {
  return {
    id: "acao-produtos",
    rotulo: "Nossa coleção",
    tipoDestino: "secao_produtos",
    destino: "#produtos",
    ...parcial,
  };
}

beforeEach(() => {
  vi.spyOn(HTMLMediaElement.prototype, "play").mockResolvedValue(undefined);
});

describe("Coleções na vitrine", () => {
  it.each([undefined, "modal_gaveta"] as const)("mantém o botão para modo %s", (modo) => {
    const aoAcionar = vi.fn();
    const acao = criarAcao({ modoExibicaoColecao: modo, subtituloDiscreto: "Veja os produtos" });
    render(
      <ItemAcaoVitrine acao={acao} ehDestaque produtos={[produto]} aoAcionarItem={aoAcionar} />,
    );
    expect(screen.queryByText(produto.nome)).not.toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: /Nossa coleção/ }));
    expect(aoAcionar.mock.calls[0]?.[0]).toEqual(acao);
  });

  it.each(["carrossel", "grade_2_colunas"] as const)(
    "preserva conteúdo e seleção em %s",
    (modo) => {
      const aoSelecionar = vi.fn();
      const aoAcionar = vi.fn();
      const acao = criarAcao({ modoExibicaoColecao: modo });
      render(
        <ItemAcaoVitrine
          acao={acao}
          ehDestaque
          produtos={[produto, { ...produto, id: "inativo", nome: "Produto oculto", ativo: false }]}
          aoSelecionarItemAcervo={aoSelecionar}
          aoAcionarItem={aoAcionar}
        />,
      );
      expect(screen.queryByText("Produto oculto")).not.toBeInTheDocument();
      expect(screen.getByText("R$ 125,00")).toBeInTheDocument();
      expect(screen.getByText("Categoria original").textContent).toBe(produto.categoria);
      expect(screen.getByAltText("").getAttribute("src")).toBe("/produto.jpg");
      fireEvent.click(screen.getByRole("button", { name: /Produto de teste/ }));
      expect(aoSelecionar).toHaveBeenCalledWith("produtos", produto.id, acao);
      fireEvent.click(screen.getByRole("button", { name: "Ver todos" }));
      expect(aoAcionar.mock.calls[0]?.[0]).toEqual(acao);
    },
  );

  it("mantém a duração e o preço de Serviços no mesmo caminho de renderização", () => {
    render(
      <ItemAcaoVitrine
        acao={criarAcao({
          tipoDestino: "secao_servicos",
          destino: "#servicos",
          modoExibicaoColecao: "grade_2_colunas",
        })}
        ehDestaque
        servicos={[servico]}
      />,
    );
    expect(screen.getByText(servico.nome)).toBeInTheDocument();
    expect(screen.getByText("30 minutos")).toBeInTheDocument();
    expect(screen.getByText("R$ 50,00")).toBeInTheDocument();
  });

  it("omite uma coleção inline sem itens ativos", () => {
    render(
      <ItemAcaoVitrine
        acao={criarAcao({ modoExibicaoColecao: "carrossel" })}
        ehDestaque
        produtos={[{ ...produto, ativo: false }]}
      />,
    );
    expect(screen.queryByRole("heading", { name: "Nossa coleção" })).not.toBeInTheDocument();
  });
});

function renderizarVitrine(
  acoes: ItemAcaoHome[],
  composicaoVisual: ConteudoPaginaPublicada["composicaoVisual"] = "imersivo",
) {
  const pagina = {
    ...CATALOGO_DEMONSTRACOES_EDITORIAIS["garage-88"]!,
    composicaoVisual,
    acoesPrincipais: acoes,
    identidade: {
      ...CATALOGO_DEMONSTRACOES_EDITORIAIS["garage-88"]!.identidade,
      celularOpcional: "+55 11 99999-1234",
    },
  };
  render(
    <ContextoAmbienteVitrine.Provider
      value={{
        containerPortal: null,
        modoPrevia: true,
        sincronizarHistoricoNavegador: false,
        registrarEventoTelemetria: vi.fn().mockResolvedValue(undefined),
      }}
    >
      <VitrinePublicaInterativa
        pagina={pagina}
        acervo={{
          produtos: [produto],
          servicos: [servico],
          profissionais: [],
          projetosPortfolio: [],
          microfluxos: [],
        }}
      />
    </ContextoAmbienteVitrine.Provider>,
  );
}

describe("Navegação do catálogo", () => {
  it("abre catálogo e detalhe a partir de uma ação antiga sem modo", async () => {
    renderizarVitrine([criarAcao()]);
    fireEvent.click(screen.getByRole("button", { name: /Nossa coleção/ }));
    const catalogo = await screen.findByRole("dialog", { name: "Produtos" }, { timeout: 5000 });
    fireEvent.click(within(catalogo).getByRole("button", { name: /Produto de teste/ }));
    const detalhe = await screen.findByRole("dialog", { name: produto.nome }, { timeout: 5000 });
    expect(within(detalhe).getByText(produto.resumo)).toBeInTheDocument();
    expect(within(detalhe).getByText("Detalhe técnico")).toBeInTheDocument();
    expect(
      within(detalhe).getByRole("button", { name: "Conversar sobre este produto" }),
    ).toBeInTheDocument();
  });

  it("mantém a navegação de Serviços e a mensagem de WhatsApp do item", async () => {
    const abrir = vi.spyOn(window, "open").mockReturnValue(null);
    renderizarVitrine([criarAcao({ tipoDestino: "secao_servicos", destino: "#servicos" })]);
    fireEvent.click(screen.getByRole("button", { name: /Nossa coleção/ }));
    const catalogo = await screen.findByRole("dialog", { name: "Serviços" }, { timeout: 5000 });
    fireEvent.click(within(catalogo).getByRole("button", { name: /Serviço de teste/ }));
    const detalhe = await screen.findByRole("dialog", { name: servico.nome }, { timeout: 5000 });
    expect(within(detalhe).getByText("30 minutos")).toBeInTheDocument();
    fireEvent.click(within(detalhe).getByRole("button", { name: "Conversar sobre este serviço" }));
    const link = new URL(abrir.mock.calls[0]![0] as string);
    expect(link.hostname).toBe("wa.me");
    expect(link.pathname).toBe("/5511999991234");
    expect(link.searchParams.get("text")).toContain(servico.nome);
  });

  it.each(["imersivo", "retrato_editorial", "galeria_editorial"] as const)(
    "preserva o CTA da seção acionada em %s",
    async (composicao) => {
      renderizarVitrine(
        [
          criarAcao({
            id: "primeira",
            rotulo: "Primeira coleção",
            modoExibicaoColecao: "carrossel",
            configuracaoCtaAcervo: { tipoAcao: "whatsapp", rotuloBotao: "CTA da primeira" },
          }),
          criarAcao({
            id: "segunda",
            rotulo: "Segunda coleção",
            modoExibicaoColecao: "grade_2_colunas",
            configuracaoCtaAcervo: { tipoAcao: "whatsapp", rotuloBotao: "CTA da segunda" },
          }),
        ],
        composicao,
      );
      const secao = screen.getByRole("heading", { name: "Segunda coleção" }).closest("section")!;
      fireEvent.click(within(secao).getByRole("button", { name: /Produto de teste/ }));
      const detalhe = await screen.findByRole("dialog", { name: produto.nome }, { timeout: 5000 });
      expect(within(detalhe).getByRole("button", { name: "CTA da segunda" })).toBeInTheDocument();
      expect(
        within(detalhe).queryByRole("button", { name: "CTA da primeira" }),
      ).not.toBeInTheDocument();
    },
  );

  it.each(["direto", "catalogo"] as const)(
    "não herda CTA de outra seção quando a origem usa o padrão: %s",
    async (caminho) => {
      renderizarVitrine([
        criarAcao({
          id: "primeira",
          rotulo: "Primeira coleção",
          modoExibicaoColecao: "carrossel",
          configuracaoCtaAcervo: { tipoAcao: "whatsapp", rotuloBotao: "CTA da primeira" },
        }),
        criarAcao({
          id: "segunda",
          rotulo: "Segunda coleção",
          modoExibicaoColecao: "grade_2_colunas",
        }),
      ]);
      const secao = screen.getByRole("heading", { name: "Segunda coleção" }).closest("section")!;
      if (caminho === "catalogo") {
        fireEvent.click(within(secao).getByRole("button", { name: "Ver todos" }));
        const catalogo = await screen.findByRole("dialog", { name: "Produtos" }, { timeout: 5000 });
        fireEvent.click(within(catalogo).getByRole("button", { name: /Produto de teste/ }));
      } else {
        fireEvent.click(within(secao).getByRole("button", { name: /Produto de teste/ }));
      }
      const detalhe = await screen.findByRole("dialog", { name: produto.nome }, { timeout: 5000 });
      expect(
        within(detalhe).getByRole("button", { name: "Conversar sobre este produto" }),
      ).toBeInTheDocument();
      expect(
        within(detalhe).queryByRole("button", { name: "CTA da primeira" }),
      ).not.toBeInTheDocument();
    },
  );
});

describe("Configuração e CTA das coleções", () => {
  it.each(["produtos", "servicos"] as const)(
    "mantém o contexto do item ao iniciar experiência: %s",
    (tipo) => {
      const iniciar = vi.fn();
      const fechar = vi.fn();
      const item = tipo === "produtos" ? produto : servico;
      render(
        <BottomSheetDetalhesItemAcervo
          aberto
          pagina={CATALOGO_DEMONSTRACOES_EDITORIAIS["garage-88"]!}
          tipo={tipo}
          item={item}
          aoFechar={fechar}
          aoIniciarMicrofluxo={iniciar}
          configuracaoCta={{
            tipoAcao: "microfluxo",
            microfluxoId: "fluxo-existente",
            rotuloBotao: "Solicitar proposta",
          }}
        />,
      );
      fireEvent.click(screen.getByRole("button", { name: "Solicitar proposta" }));
      expect(fechar).toHaveBeenCalledOnce();
      expect(iniciar).toHaveBeenCalledWith(
        "fluxo-existente",
        tipo === "produtos" ? { produtoId: item.id } : { servicoId: item.id },
      );
    },
  );

  it.each(["Carrossel Swipe", "2 por Linha (Grid)", "Gaveta / Modal"])(
    "altera somente o modo no painel ao escolher %s",
    (rotulo) => {
      const fluxo = {
        ...criarMicrofluxoPadraoParaTestes({
          organizacaoId: "org-teste",
          nomeOrganizacao: "Cliente",
          modelo: "catalogo",
        }),
        tipoAcao: "secao_produtos" as const,
        configuracaoCtaAcervo: { tipoAcao: "microfluxo" as const, microfluxoId: "fluxo-existente" },
      };
      const atualizar = vi.fn();
      render(
        <SecaoColecaoAcervoExperiencia
          fluxoAtual={fluxo}
          microfluxos={[]}
          podeAlterar
          aoAtualizarFluxo={atualizar}
        />,
      );
      fireEvent.click(
        screen.getByRole("button", { name: new RegExp(rotulo.replace(/[()]/g, "\\$&")) }),
      );
      const novo = atualizar.mock.calls[0]![0](fluxo);
      const modo =
        rotulo === "Carrossel Swipe"
          ? "carrossel"
          : rotulo === "2 por Linha (Grid)"
            ? "grade_2_colunas"
            : "modal_gaveta";
      expect(novo).toEqual({ ...fluxo, modoExibicaoColecao: modo });
    },
  );
});
