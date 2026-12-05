"use client";

import { useState, type CSSProperties, type MouseEvent, type ReactNode } from "react";
import { Check, ChevronRight, Copy, Sparkles, UtensilsCrossed, X } from "lucide-react";
import type {
  ItemAcaoHome,
  ModoFundoEquipeEditorial,
  TipoIconeAcaoHome,
} from "@/dominio/entidades/paginaPublicada";
import { MAPA_ICONES_POR_ID } from "@/dominio/entidades/catalogoIconesEditorial";
import { combinarClasses } from "@/utilitarios/combinarClasses";
import {
  obterClasseAnimacaoDestaque,
  resolverAnimacaoDestaque,
} from "@/dominio/microfluxos/animacaoDestaque";
import type { NivelDestaqueVitrine } from "@/dominio/microfluxos/nivelDestaqueVitrine";
import { ESTILOS_NIVEL_DESTAQUE_VITRINE } from "./estilosNivelDestaqueVitrine";
import {
  ehAcaoEquipe,
  obterVisibilidadeEquipe,
} from "@/dominio/editorial/posicionamentoEquipeVitrine";
import type { PreviaEquipeVitrine } from "@/dominio/editorial/previaEquipeVitrine";
import type { ModoExibicaoVideos, VideoYoutubeItem } from "@/dominio/objetos-valor/videoYoutube";
import type { ProdutoCatalogo, ServicoOrganizacao } from "@/dominio/entidades/catalogoConteudo";
import { AcaoEquipeVitrine, type ManipuladorAcaoHome } from "./AcaoEquipeVitrine";
import { CardAcaoVitrineCompacto } from "./CardAcaoVitrineCompacto";
import { SecaoVideosYoutube } from "./SecaoVideosYoutube";
import {
  ehModoImersivoTelaCheia,
  ehModoLayoutInlineAcervo,
  MODO_EXIBICAO_COLECAO_PADRAO,
} from "@/dominio/editorial/modosColecaoAcervo";
import { SecaoColecaoAcervoHome } from "./acervo/SecaoColecaoAcervoHome";
import { SecaoColecaoImersivaHome } from "./acervo/imersivo/SecaoColecaoImersivaHome";

function ehDestinoExterno(destino: string): boolean {
  return /^https?:\/\//i.test(destino);
}

export function renderizarIconeAcao(acao: ItemAcaoHome): ReactNode {
  const iconeEscolhido: TipoIconeAcaoHome = acao.icone ?? "automatico";

  if (iconeEscolhido !== "automatico" && MAPA_ICONES_POR_ID[iconeEscolhido]) {
    const item = MAPA_ICONES_POR_ID[iconeEscolhido]!;
    return item.componente({ className: "h-4 w-4 shrink-0", "aria-hidden": true });
  }

  if (acao.tipoDestino === "whatsapp") {
    return MAPA_ICONES_POR_ID["whatsapp"]?.componente({
      className: "h-4 w-4 shrink-0",
      "aria-hidden": true,
    });
  }
  if (acao.tipoDestino === "telefone") {
    return MAPA_ICONES_POR_ID["telefone"]?.componente({
      className: "h-4 w-4 shrink-0",
      "aria-hidden": true,
    });
  }
  if (acao.tipoDestino === "secao_produtos") {
    return MAPA_ICONES_POR_ID["produtos"]?.componente({
      className: "h-4 w-4 shrink-0",
      "aria-hidden": true,
    });
  }
  if (acao.tipoDestino === "secao_servicos") {
    return MAPA_ICONES_POR_ID["servicos"]?.componente({
      className: "h-4 w-4 shrink-0",
      "aria-hidden": true,
    });
  }
  if (acao.tipoDestino === "secao_portfolio") {
    return MAPA_ICONES_POR_ID["portfolio"]?.componente({
      className: "h-4 w-4 shrink-0",
      "aria-hidden": true,
    });
  }
  if (acao.tipoDestino === "secao_equipe") {
    return MAPA_ICONES_POR_ID["equipe"]?.componente({
      className: "h-4 w-4 shrink-0",
      "aria-hidden": true,
    });
  }
  if (acao.tipoDestino === "link_externo") {
    return MAPA_ICONES_POR_ID["link"]?.componente({
      className: "h-4 w-4 shrink-0",
      "aria-hidden": true,
    });
  }
  if (acao.tipoDestino === "publicacao_post") {
    return MAPA_ICONES_POR_ID["comunicado"]?.componente({
      className: "h-4 w-4 shrink-0",
      "aria-hidden": true,
    });
  }
  if (acao.tipoDestino === "cardapio") {
    return <UtensilsCrossed className="h-4 w-4 shrink-0" aria-hidden="true" />;
  }
  if (acao.tipoDestino === "agenda") {
    return MAPA_ICONES_POR_ID["agendamento"]?.componente({
      className: "h-4 w-4 shrink-0",
      "aria-hidden": true,
    });
  }
  if (acao.tipoDestino === "microfluxo") {
    if (/conectar|falar|consultor/i.test(acao.destino + acao.rotulo)) {
      return MAPA_ICONES_POR_ID["conectar"]?.componente({
        className: "h-4 w-4 shrink-0",
        "aria-hidden": true,
      });
    }
    if (/catalogo|estoque|veiculo|produto/i.test(acao.destino + acao.rotulo)) {
      return MAPA_ICONES_POR_ID["catalogo"]?.componente({
        className: "h-4 w-4 shrink-0",
        "aria-hidden": true,
      });
    }
    if (/planejar|orcamento|estimativa/i.test(acao.destino + acao.rotulo)) {
      return MAPA_ICONES_POR_ID["cotacao"]?.componente({
        className: "h-4 w-4 shrink-0",
        "aria-hidden": true,
      });
    }
    return <Sparkles className="h-4 w-4 shrink-0" aria-hidden="true" />;
  }

  return null;
}

export type ManipuladorSelecaoItemAcervo = (
  tipo: "produtos" | "servicos",
  itemId: string,
  acaoOrigem: ItemAcaoHome,
) => void;

export interface PropriedadesItemAcaoVitrine {
  readonly acao: ItemAcaoHome;
  readonly ehDestaque: boolean;
  readonly nivelDestaque?: NivelDestaqueVitrine;
  readonly formatoCompacto?: boolean;
  readonly aoAcionarItem?: ManipuladorAcaoHome;
  readonly aoSelecionarItemAcervo?: ManipuladorSelecaoItemAcervo;
  readonly previaEquipe?: PreviaEquipeVitrine;
  readonly modoFundoEquipe?: ModoFundoEquipeEditorial;
  readonly videosYoutube?: readonly VideoYoutubeItem[];
  readonly modoExibicaoVideos?: ModoExibicaoVideos;
  readonly autoplayVideos?: boolean;
  readonly ocultarTituloVideos?: boolean;
  readonly produtos?: readonly ProdutoCatalogo[];
  readonly servicos?: readonly ServicoOrganizacao[];
}

export function ItemAcaoVitrine({
  acao,
  ehDestaque,
  nivelDestaque,
  formatoCompacto = false,
  aoAcionarItem,
  aoSelecionarItemAcervo,
  previaEquipe,
  modoFundoEquipe,
  videosYoutube = [],
  modoExibicaoVideos = "carrossel",
  autoplayVideos = false,
  ocultarTituloVideos = false,
  produtos = [],
  servicos = [],
}: PropriedadesItemAcaoVitrine) {
  function ehNavegadorInternoApp(): boolean {
    if (typeof navigator === "undefined") return false;
    return /Instagram|FBAN|FBAV|FB_IAB/i.test(navigator.userAgent);
  }

  const [modalNavegadorAberto, setModalNavegadorAberto] = useState(false);
  const [linkCopiado, setLinkCopiado] = useState(false);
  const nivelResolvido: NivelDestaqueVitrine =
    nivelDestaque ?? (ehDestaque ? "primario" : "terciario");
  const ehPrimario = nivelResolvido === "primario";
  const ehBotaoDestaque = nivelResolvido === "primario" || nivelResolvido === "secundario";
  if (previaEquipe && ehAcaoEquipe(acao)) {
    const visibilidade = obterVisibilidadeEquipe(acao.posicionamentoEquipe, "lista_acoes");
    if (!visibilidade.mobile && !visibilidade.desktop) return null;
    return (
      <AcaoEquipeVitrine
        acao={acao}
        previa={previaEquipe}
        destaque={ehDestaque}
        modoFundo={modoFundoEquipe}
        aoAcionarItem={aoAcionarItem}
        className={
          visibilidade.mobile
            ? visibilidade.desktop
              ? undefined
              : "@5xl:hidden"
            : "hidden @5xl:flex"
        }
      />
    );
  }

  if (acao.tipoDestino === "secao_produtos" || acao.tipoDestino === "secao_servicos") {
    const modo = acao.modoExibicaoColecao ?? MODO_EXIBICAO_COLECAO_PADRAO;
    const tipoColecao = acao.tipoDestino === "secao_produtos" ? "produtos" : "servicos";

    if (ehModoImersivoTelaCheia(modo)) {
      return (
        <SecaoColecaoImersivaHome
          tipo={tipoColecao}
          tituloSecao={acao.tituloSecao || acao.rotulo}
          produtos={produtos}
          servicos={servicos}
          aoAbrirImersivo={(itemId) => {
            if (itemId && aoSelecionarItemAcervo) {
              aoSelecionarItemAcervo(tipoColecao, itemId, acao);
            } else {
              aoAcionarItem?.(acao);
            }
          }}
        />
      );
    }

    if (ehModoLayoutInlineAcervo(modo)) {
      return (
        <SecaoColecaoAcervoHome
          tipo={tipoColecao}
          tituloSecao={acao.tituloSecao || acao.rotulo}
          modo={modo}
          produtos={produtos}
          servicos={servicos}
          aoAbrirGavetaDetalhe={(tipoItem, itemId) => {
            if (itemId && aoSelecionarItemAcervo) {
              aoSelecionarItemAcervo(tipoItem, itemId, acao);
            } else {
              aoAcionarItem?.(acao);
            }
          }}
        />
      );
    }
  }

  if (acao.tipoDestino === "secao_videos") {
    const videosFiltrados =
      acao.videoIds && acao.videoIds.length > 0
        ? videosYoutube.filter((v) => acao.videoIds!.includes(v.id))
        : videosYoutube;
    if (videosFiltrados.length === 0) return null;
    return (
      <SecaoVideosYoutube
        videos={videosFiltrados}
        modoExibicao={modoExibicaoVideos}
        autoplay={autoplayVideos}
        tituloSecao={ocultarTituloVideos ? undefined : acao.tituloSecao || acao.rotulo}
      />
    );
  }

  if (formatoCompacto && !ehBotaoDestaque) {
    return (
      <CardAcaoVitrineCompacto
        acao={acao}
        icone={renderizarIconeAcao(acao)}
        aoAcionarItem={aoAcionarItem}
      />
    );
  }

  const estiloNivel = ESTILOS_NIVEL_DESTAQUE_VITRINE[nivelResolvido];
  const externo = ehDestinoExterno(acao.destino);
  const botaoDestaqueCompacto = ehBotaoDestaque && formatoCompacto;
  const classesBaseItem = combinarClasses(
    "group flex w-full items-center justify-between transition-all duration-300 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--editorial-texto)] hover:scale-[1.01]",
    botaoDestaqueCompacto ? "gap-1.5 px-3" : "gap-3 px-5",
    estiloNivel.container,
  );

  const iconeItem = renderizarIconeAcao(acao);
  const conteudoInterno = (
    <div className="relative z-10 flex w-full min-w-0 items-center justify-between">
      <div
        className={combinarClasses(
          "flex min-w-0 items-center",
          botaoDestaqueCompacto ? "w-full justify-center gap-1.5" : "gap-3",
          ehBotaoDestaque && !botaoDestaqueCompacto ? "w-full justify-center" : "",
        )}
      >
        {iconeItem ? (
          <div
            className={combinarClasses(
              "flex shrink-0 items-center justify-center rounded-lg transition-transform duration-200 group-hover:scale-110",
              botaoDestaqueCompacto ? "h-6 w-6" : "h-8 w-8",
              estiloNivel.icone,
            )}
          >
            {iconeItem}
          </div>
        ) : null}

        {ehBotaoDestaque ? (
          <span
            className={combinarClasses(
              "truncate font-semibold tracking-wide",
              botaoDestaqueCompacto ? "text-xs" : "text-sm",
            )}
          >
            {acao.rotulo}
          </span>
        ) : (
          <span className="flex flex-col items-start">
            <span className="text-sm font-medium tracking-wide">{acao.rotulo}</span>
            {acao.subtituloDiscreto ? (
              <span className="mt-0.5 text-[11px] text-[var(--editorial-texto-secundario)]">
                {acao.subtituloDiscreto}
              </span>
            ) : null}
          </span>
        )}
      </div>

      {!ehBotaoDestaque ? (
        <ChevronRight
          aria-hidden="true"
          className="h-5 w-5 shrink-0 opacity-70 transition-transform duration-200 group-hover:translate-x-1 group-hover:opacity-100"
        />
      ) : null}
    </div>
  );

  const animacaoDestaque = ehPrimario
    ? resolverAnimacaoDestaque(acao.animacaoDestaque, acao.animarBordaDestaque)
    : "nenhuma";
  const classesAnimacaoDestaque = obterClasseAnimacaoDestaque(animacaoDestaque);
  const estiloBrilho =
    ehPrimario && acao.corBrilhoBorda
      ? ({ "--editorial-brilho-borda": acao.corBrilhoBorda } as CSSProperties)
      : undefined;

  const elementoBotao = aoAcionarItem ? (
    <button
      type="button"
      data-acao-home-id={acao.id}
      data-nivel-destaque={nivelResolvido}
      data-formato-card={formatoCompacto ? "metade" : "inteiro"}
      style={estiloBrilho}
      onClick={(evento) => {
        if (acao.requerNavegadorExterno && ehNavegadorInternoApp()) {
          evento.preventDefault();
          setLinkCopiado(false);
          setModalNavegadorAberto(true);
          return;
        }
        aoAcionarItem(acao, evento.currentTarget);
      }}
      className={combinarClasses(classesBaseItem, classesAnimacaoDestaque)}
    >
      {conteudoInterno}
    </button>
  ) : (
    <a
      href={acao.destino}
      data-nivel-destaque={nivelResolvido}
      data-formato-card={formatoCompacto ? "metade" : "inteiro"}
      style={estiloBrilho}
      {...(externo ? { target: "_blank", rel: "noopener noreferrer" } : {})}
      onClick={(evento: MouseEvent<HTMLAnchorElement>) => {
        if (acao.requerNavegadorExterno && ehNavegadorInternoApp()) {
          evento.preventDefault();
          setLinkCopiado(false);
          setModalNavegadorAberto(true);
        }
      }}
      className={combinarClasses(classesBaseItem, classesAnimacaoDestaque)}
    >
      {conteudoInterno}
    </a>
  );

  const modalNavegadorExterno = modalNavegadorAberto ? (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby={`titulo-navegador-externo-${acao.id}`}
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4 backdrop-blur-xs"
      onClick={() => setModalNavegadorAberto(false)}
    >
      <div
        className="relative w-full max-w-sm rounded-2xl border border-white/15 bg-zinc-950 p-5 text-white shadow-2xl"
        onClick={(evento) => evento.stopPropagation()}
      >
        <button
          type="button"
          onClick={() => setModalNavegadorAberto(false)}
          aria-label="Fechar"
          className="absolute top-3.5 right-3.5 rounded-lg p-1.5 text-zinc-400 transition hover:bg-white/10 hover:text-white"
        >
          <X className="h-4 w-4" />
        </button>

        <h3
          id={`titulo-navegador-externo-${acao.id}`}
          className="pr-6 text-base font-semibold text-white"
        >
          Continue no navegador
        </h3>
        <p className="mt-1 text-sm text-zinc-400">
          Este link precisa do navegador do celular para funcionar.
        </p>

        <div className="mt-3 rounded-xl border border-white/10 bg-white/5 px-3.5 py-3 text-sm font-medium text-white">
          Toque em ••• → Abrir no navegador
        </div>

        <div className="my-4 flex items-center gap-3">
          <span className="h-px flex-1 bg-white/10" />
          <span className="text-xs font-medium text-zinc-500 uppercase">ou</span>
          <span className="h-px flex-1 bg-white/10" />
        </div>

        <button
          type="button"
          onClick={async () => {
            try {
              await navigator.clipboard.writeText(acao.destino);
              setLinkCopiado(true);
            } catch {
              // Ignora falha de clipboard em ambientes restritos.
            }
          }}
          className="flex w-full items-center justify-center gap-2 rounded-xl bg-white px-4 py-2.5 text-sm font-semibold text-zinc-950 transition hover:bg-zinc-200"
        >
          <Copy className="h-4 w-4" />
          <span>Copiar link</span>
        </button>

        {linkCopiado ? (
          <p className="mt-2.5 flex items-center justify-center gap-1.5 text-center text-xs font-medium text-emerald-400">
            <Check className="h-3.5 w-3.5 shrink-0" />
            <span>Copiado! Cole no seu navegador.</span>
          </p>
        ) : null}
      </div>
    </div>
  ) : null;

  if (ehBotaoDestaque && acao.subtituloDiscreto) {
    return (
      <div className="flex w-full flex-col items-center gap-1.5">
        {elementoBotao}
        <p className="px-2 text-center text-xs font-medium text-[var(--editorial-texto-secundario)] opacity-80">
          {acao.subtituloDiscreto}
        </p>
        {modalNavegadorExterno}
      </div>
    );
  }

  return (
    <div className="w-full">
      {elementoBotao}
      {modalNavegadorExterno}
    </div>
  );
}
