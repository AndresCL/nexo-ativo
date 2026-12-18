"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { ArrowLeft, Search, Volume2, VolumeX, X } from "lucide-react";
import { AnimatePresence, motion } from "motion/react";
import {
  CURVA_EDITORIAL,
  DURACOES_SEGUNDOS,
} from "@/componentes/interface/constantesAnimacao";
import { usePreferenciaMovimentoReduzido } from "@/ganchos/usarPreferenciaMovimentoReduzido";
import {
  obterListaImagensMidia,
  type MidiaItemCatalogo,
  type ProdutoCatalogo,
  type ServicoOrganizacao,
} from "@/dominio/entidades/catalogoConteudo";
import {
  gerarVariaveisCssBottomSheetEditorial,
  obterDescritorTipografiaEditorial,
  type ConfiguracaoCtaAcervo,
  type ConteudoPaginaPublicada,
} from "@/dominio/entidades/paginaPublicada";
import {
  adaptarProdutosParaCatalogo,
  adaptarServicosParaCatalogo,
  extrairCategoriasCatalogo,
  filtrarEOrdenarCatalogo,
  normalizarTextoBusca,
} from "@/dominio/editorial/filtroCatalogoAcervo";
import { construirCaminhoCompartilhamentoItemExperiencia } from "@/dominio/microfluxos/conclusaoMicrofluxo";
import { useCurtidaItemAcervo } from "@/ganchos/usarCurtidaItemAcervo";
import { compartilharUrlComFallback } from "@/utilitarios/compartilharUrl";
import { registrarVisualizacaoItemAcervo } from "@/utilitarios/registrarVisualizacaoItemAcervo";
import { useAmbienteVitrine } from "../../contextoAmbienteVitrine";
import { BotaoCtaItemAcervo } from "../BotaoCtaItemAcervo";
import { ConteudoDetalhesItemAcervo } from "../BottomSheetDetalhesItemAcervo";
import { SlideMidiaHorizontalItem } from "./SlideMidiaHorizontalItem";
import { SobreposicaoEditorialItem } from "./SobreposicaoEditorialItem";

export interface PropriedadesVisualizadorAcervoImersivo {
  readonly aberto: boolean;
  readonly tipo: "produtos" | "servicos";
  readonly pagina: ConteudoPaginaPublicada;
  readonly produtos: readonly ProdutoCatalogo[];
  readonly servicos: readonly ServicoOrganizacao[];
  readonly itemInicialId?: string | null;
  readonly identificadorExperiencia?: string | null;
  readonly configuracaoCta?: ConfiguracaoCtaAcervo;
  readonly whatsappFallbackOpcional?: string;
  readonly aoFechar: () => void;
  readonly aoAbrirDetalhesItem: (tipo: "produtos" | "servicos", itemId: string) => void;
  readonly detalhesAberto?: boolean;
  readonly aoAcionarMicrofluxo?: (microfluxoId: string) => void;
}

function obterMidiasDoItem(item: ProdutoCatalogo | ServicoOrganizacao): readonly MidiaItemCatalogo[] {
  const urlPrincipal =
    "especificacoesCurtas" in item ? item.urlImagemPrincipal : item.urlImagemOpcional;
  const principal: MidiaItemCatalogo | null = urlPrincipal
    ? { url: urlPrincipal, pontoFocal: item.pontoFocalImagem }
    : null;
  return obterListaImagensMidia(principal, item.imagens);
}

export function VisualizadorAcervoImersivo({
  aberto,
  tipo,
  pagina,
  produtos,
  servicos,
  itemInicialId,
  identificadorExperiencia,
  configuracaoCta,
  whatsappFallbackOpcional,
  aoFechar,
  aoAbrirDetalhesItem,
  detalhesAberto = false,
  aoAcionarMicrofluxo,
}: PropriedadesVisualizadorAcervoImersivo) {
  const { containerPortal, modoPrevia } = useAmbienteVitrine();
  const estaContido = containerPortal !== null;
  const movimentoReduzido = usePreferenciaMovimentoReduzido();
  const feedRef = useRef<HTMLDivElement | null>(null);

  const [categoriaSelecionada, setCategoriaSelecionada] = useState<string | null>(null);
  const [buscaAberta, setBuscaAberta] = useState(false);
  const [termoBusca, setTermoBusca] = useState("");
  const [indiceAtivo, setIndiceAtivo] = useState(0);
  const [indiceMidiaAtiva, setIndiceMidiaAtiva] = useState(0);
  const [progressoMidiaAtiva, setProgressoMidiaAtiva] = useState(0);
  const [mudo, setMudo] = useState(true);
  const [itemCompartilhadoId, setItemCompartilhadoId] = useState<string | null>(null);

  const tipografia = obterDescritorTipografiaEditorial(pagina.tipografiaId);

  const itensBrutos = useMemo(
    () =>
      (tipo === "produtos" ? produtos : servicos).filter((item) => item.ativo),
    [tipo, produtos, servicos],
  );

  const itensCatalogoBase = useMemo(
    () =>
      tipo === "produtos"
        ? adaptarProdutosParaCatalogo(produtos)
        : adaptarServicosParaCatalogo(servicos),
    [tipo, produtos, servicos],
  );

  const opcoesCategoria = useMemo(
    () =>
      extrairCategoriasCatalogo(itensCatalogoBase).map((cat) => ({
        valor: cat.nome,
        rotulo: cat.nome,
        quantidade: cat.quantidade,
      })),
    [itensCatalogoBase],
  );

  const idsFiltrados = useMemo(() => {
    const filtrados = filtrarEOrdenarCatalogo(itensCatalogoBase, {
      termoBusca: "",
      categoriaSelecionada,
      ordenacao: "destaque",
    });
    return new Set(filtrados.map((i) => i.id));
  }, [itensCatalogoBase, categoriaSelecionada]);

  const itensVisiveis = useMemo(
    () => itensBrutos.filter((item) => idsFiltrados.has(item.id)),
    [itensBrutos, idsFiltrados],
  );

  const itemAtual = itensVisiveis[indiceAtivo] ?? itensVisiveis[0] ?? null;
  const midiasItemAtual = useMemo(
    () => (itemAtual ? obterMidiasDoItem(itemAtual) : []),
    [itemAtual],
  );
  const midiaAtivaEhVideo = midiasItemAtual[indiceMidiaAtiva]?.tipo === "video";

  const { curtido, totalCurtidas, totalEnvios, alternarCurtida, registrarEnvio } =
    useCurtidaItemAcervo(pagina.organizacaoId, tipo, itemAtual?.id ?? null);

  // Registra visualização do item ativo no reel após 1s (ignora scroll rápido e modo prévia)
  useEffect(() => {
    if (!aberto || !itemAtual || modoPrevia) return;
    const itemIdAtual = itemAtual.id;
    const timer = window.setTimeout(() => {
      registrarVisualizacaoItemAcervo(pagina.organizacaoId, tipo, itemIdAtual, modoPrevia);
    }, 1000);
    return () => window.clearTimeout(timer);
  }, [aberto, itemAtual, pagina.organizacaoId, tipo, modoPrevia]);

  // Posiciona no item do deeplink ao abrir
  useEffect(() => {
    if (!aberto || !itemInicialId) return;
    const idx = itensVisiveis.findIndex((i) => i.id === itemInicialId);
    if (idx >= 0) {
      setIndiceAtivo(idx);
      requestAnimationFrame(() => {
        const el = feedRef.current;
        if (el) el.scrollTo({ top: idx * el.clientHeight, behavior: "instant" });
      });
    }
  }, [aberto, itemInicialId, itensVisiveis]);

  // Reset de scroll ao trocar categoria
  useEffect(() => {
    setIndiceAtivo(0);
    setIndiceMidiaAtiva(0);
    if (feedRef.current) {
      feedRef.current.scrollTo({ top: 0, behavior: "instant" });
    }
  }, [categoriaSelecionada]);

  const sugestoesBusca = useMemo(() => {
    const termo = normalizarTextoBusca(termoBusca);
    if (!termo) return [];
    return itensCatalogoBase
      .filter((i) => normalizarTextoBusca(`${i.nome} ${i.categoria ?? ""}`).includes(termo))
      .slice(0, 6);
  }, [itensCatalogoBase, termoBusca]);

  // Tecla ESC fecha
  useEffect(() => {
    if (!aberto) return;
    const aoTeclar = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        if (buscaAberta) {
          setBuscaAberta(false);
          setTermoBusca("");
        } else {
          aoFechar();
        }
      }
    };
    window.addEventListener("keydown", aoTeclar);
    return () => window.removeEventListener("keydown", aoTeclar);
  }, [aberto, buscaAberta, aoFechar]);

  const aoRolarVertical = () => {
    const el = feedRef.current;
    if (!el || el.clientHeight === 0) return;
    const novoIdx = Math.round(el.scrollTop / el.clientHeight);
    if (novoIdx !== indiceAtivo && novoIdx >= 0 && novoIdx < itensVisiveis.length) {
      setIndiceAtivo(novoIdx);
      setIndiceMidiaAtiva(0);
    }
  };

  const irParaItemPorId = useCallback(
    (itemId: string) => {
      setCategoriaSelecionada(null);
      setBuscaAberta(false);
      setTermoBusca("");
      const idx = itensBrutos.findIndex((i) => i.id === itemId);
      if (idx >= 0) {
        setIndiceAtivo(idx);
        requestAnimationFrame(() => {
          const el = feedRef.current;
          if (el) el.scrollTo({ top: idx * el.clientHeight, behavior: "smooth" });
        });
      }
    },
    [itensBrutos],
  );

  const aoCompartilhar = useCallback(async () => {
    if (!itemAtual || typeof window === "undefined") return;
    const origem = window.location.origin;
    const slug = pagina.identificadorPublico;
    const url = identificadorExperiencia
      ? `${origem}${construirCaminhoCompartilhamentoItemExperiencia(slug, identificadorExperiencia, itemAtual.id)}`
      : `${origem}/${encodeURIComponent(slug)}?item=${encodeURIComponent(itemAtual.id)}`;

    const idCompartilhado = itemAtual.id;
    await compartilharUrlComFallback({
      url,
      titulo: itemAtual.nome,
    });
    void registrarEnvio();
    setItemCompartilhadoId(idCompartilhado);
    window.setTimeout(() => {
      setItemCompartilhadoId((atual) => (atual === idCompartilhado ? null : atual));
    }, 2000);
  }, [itemAtual, pagina.identificadorPublico, identificadorExperiencia, registrarEnvio]);

  const conteudo = (
    <AnimatePresence>
      {aberto ? (
        <motion.div
          key={`imersivo-${tipo}`}
          role="dialog"
          aria-modal="true"
          aria-label={tipo === "produtos" ? "Vitrine imersiva de produtos" : "Vitrine imersiva de serviços"}
          initial={movimentoReduzido ? { opacity: 0 } : { opacity: 0, y: 24, scale: 0.985 }}
          animate={movimentoReduzido ? { opacity: 1 } : { opacity: 1, y: 0, scale: 1 }}
          exit={movimentoReduzido ? { opacity: 0 } : { opacity: 0, y: 24, scale: 0.985 }}
          transition={{
            duration: DURACOES_SEGUNDOS.transicaoEtapa,
            ease: CURVA_EDITORIAL,
          }}
          onClick={(e) => {
            if (e.target === e.currentTarget) {
              aoFechar();
            }
          }}
          className={
            estaContido
              ? "absolute inset-0 z-[38] flex h-full flex-col overflow-hidden bg-black text-white will-change-transform"
              : "fixed inset-0 z-[38] flex h-dvh flex-col overflow-hidden bg-black text-white will-change-transform lg:bg-black/60 lg:backdrop-blur-xs"
          }
        >
          <div
            onClick={(e) => {
              if (e.target === e.currentTarget) {
                aoFechar();
              }
            }}
            className={
              estaContido
                ? "mx-auto flex h-full w-full items-center justify-center"
                : "mx-auto flex h-full w-full max-w-4xl items-center justify-center lg:px-6"
            }
          >
          <div
            className={
              estaContido
                ? "flex h-full w-full items-stretch justify-center"
                : "flex h-full w-full items-stretch justify-center lg:h-[min(86dvh,760px)] lg:w-full lg:overflow-hidden lg:rounded-3xl lg:shadow-2xl"
            }
          >
          <div
            className={
              estaContido
                ? "relative flex h-full w-full flex-col overflow-hidden bg-black"
                : "relative flex h-full w-full max-w-lg flex-col overflow-hidden bg-black lg:w-1/2 lg:max-w-none lg:flex-1"
            }
          >
          {/* Traços de progresso horizontal (estilo Stories editorial 60fps) */}
          {midiasItemAtual.length > 0 ? (
            <div className="pointer-events-none absolute inset-x-4 top-[max(0.65rem,env(safe-area-inset-top))] z-30 flex gap-1.5">
              {midiasItemAtual.map((_, idx) => {
                const escala =
                  idx < indiceMidiaAtiva
                    ? 1
                    : idx === indiceMidiaAtiva
                      ? progressoMidiaAtiva
                      : 0;
                return (
                  <span
                    key={idx}
                    className="relative h-[2px] flex-1 overflow-hidden rounded-full bg-white/30"
                  >
                    <span
                      style={{ transform: `scaleX(${escala})` }}
                      className="absolute inset-0 origin-left rounded-full bg-white will-change-transform"
                    />
                  </span>
                );
              })}
            </div>
          ) : null}

          {/* Barra superior minimalista com categorias inline e busca expansível */}
          <div className="pointer-events-none absolute inset-x-4 top-[max(1.25rem,calc(env(safe-area-inset-top)+0.6rem))] z-30 flex flex-col gap-2">
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={aoFechar}
                aria-label="Voltar para a vitrine"
                className="pointer-events-auto inline-flex h-9 w-9 shrink-0 cursor-pointer items-center justify-center rounded-full border border-white/15 bg-black/30 text-white backdrop-blur-sm transition hover:bg-black/50"
              >
                <ArrowLeft className="h-4 w-4" aria-hidden="true" />
              </button>

              {buscaAberta ? (
                <div className="pointer-events-auto flex h-9 flex-1 items-center gap-2 rounded-full border border-white/20 bg-black/55 px-3 backdrop-blur-md">
                  <Search className="h-3.5 w-3.5 shrink-0 text-white/70" aria-hidden="true" />
                  <input
                    type="search"
                    autoFocus
                    value={termoBusca}
                    onChange={(e) => setTermoBusca(e.target.value)}
                    placeholder="Buscar item..."
                    className="w-full bg-transparent text-xs text-white placeholder:text-white/55 focus:outline-hidden"
                  />
                  <button
                    type="button"
                    onClick={() => {
                      setBuscaAberta(false);
                      setTermoBusca("");
                    }}
                    aria-label="Fechar busca"
                    className="cursor-pointer text-white/75 hover:text-white"
                  >
                    <X className="h-3.5 w-3.5" aria-hidden="true" />
                  </button>
                </div>
              ) : (
                <>
                  <div className="flex-1" />

                  <div className="pointer-events-auto flex shrink-0 items-center gap-1.5">
                    {midiaAtivaEhVideo ? (
                      <button
                        type="button"
                        onClick={() => setMudo((m) => !m)}
                        aria-label={mudo ? "Ativar som" : "Desativar som"}
                        className="inline-flex h-9 w-9 cursor-pointer items-center justify-center rounded-full border border-white/15 bg-black/30 text-white backdrop-blur-sm transition hover:bg-black/50"
                      >
                        {mudo ? (
                          <VolumeX className="h-4 w-4" aria-hidden="true" />
                        ) : (
                          <Volume2 className="h-4 w-4" aria-hidden="true" />
                        )}
                      </button>
                    ) : null}

                    {itensBrutos.length > 6 ? (
                      <button
                        type="button"
                        onClick={() => setBuscaAberta(true)}
                        aria-label="Buscar item"
                        className="inline-flex h-9 w-9 cursor-pointer items-center justify-center rounded-full border border-white/15 bg-black/30 text-white backdrop-blur-sm transition hover:bg-black/50"
                      >
                        <Search className="h-4 w-4" aria-hidden="true" />
                      </button>
                    ) : null}
                  </div>
                </>
              )}
            </div>

            {buscaAberta && sugestoesBusca.length > 0 ? (
              <div className="pointer-events-auto ml-11 overflow-hidden rounded-xl border border-white/15 bg-black/75 backdrop-blur-md">
                {sugestoesBusca.map((sugestao) => (
                  <button
                    key={sugestao.id}
                    type="button"
                    onClick={() => irParaItemPorId(sugestao.id)}
                    className="flex w-full cursor-pointer items-center justify-between gap-2 border-b border-white/10 px-3.5 py-2.5 text-left text-xs text-white last:border-b-0 hover:bg-white/10"
                  >
                    <span className="truncate font-medium">{sugestao.nome}</span>
                    {sugestao.categoria ? (
                      <span className="shrink-0 text-[10px] text-white/60">
                        {sugestao.categoria}
                      </span>
                    ) : null}
                  </button>
                ))}
              </div>
            ) : null}
          </div>

          {/* Feed vertical com scroll-snap */}
          <div
            ref={feedRef}
            onScroll={aoRolarVertical}
            className="h-full w-full snap-y snap-mandatory overflow-y-auto overscroll-y-contain [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
          >
            {itensVisiveis.map((item, idx) => {
              const ehAtivo = idx === indiceAtivo;
              const midias = obterMidiasDoItem(item);
              return (
                <section
                  key={item.id}
                  className={`relative ${estaContido ? "h-full" : "h-dvh"} w-full shrink-0 snap-start overflow-hidden`}
                >
                  <SlideMidiaHorizontalItem
                    midias={midias}
                    tituloItem={item.nome}
                    ativo={ehAtivo}
                    manterVideoMontado={Math.abs(idx - indiceAtivo) <= 2}
                    pausadoExternamente={detalhesAberto || buscaAberta}
                    mudo={mudo}
                    aoAlterarIndiceMidia={ehAtivo ? setIndiceMidiaAtiva : undefined}
                    aoAtualizarProgresso={ehAtivo ? setProgressoMidiaAtiva : undefined}
                  />

                  <SobreposicaoEditorialItem
                    estaContido={estaContido}
                    pagina={pagina}
                    tipo={tipo}
                    classeTitulo={tipografia.classeTitulo}
                    item={item}
                    configuracaoCta={configuracaoCta}
                    whatsappFallbackOpcional={whatsappFallbackOpcional}
                    aoAcionarMicrofluxo={aoAcionarMicrofluxo}
                    curtido={ehAtivo ? curtido : false}
                    totalCurtidas={ehAtivo ? totalCurtidas : 0}
                    totalEnvios={ehAtivo ? totalEnvios : 0}
                    aoAlternarCurtida={alternarCurtida}
                    compartilhadoRecentemente={itemCompartilhadoId === item.id}
                    aoCompartilhar={aoCompartilhar}
                    aoAbrirDetalhes={() => aoAbrirDetalhesItem(tipo, item.id)}
                    temProximoItem={idx < itensVisiveis.length - 1}
                    aoIrParaProximoItem={() => {
                      const el = feedRef.current;
                      if (el) el.scrollTo({ top: (idx + 1) * el.clientHeight, behavior: "smooth" });
                    }}
                    barraCategorias={
                      opcoesCategoria.length > 1 ? (
                        <div className="flex items-center gap-1.5 overflow-x-auto [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
                          <button
                            type="button"
                            onClick={() => setCategoriaSelecionada(null)}
                            className={`shrink-0 cursor-pointer rounded-full px-3 py-1.5 text-[11px] font-medium transition backdrop-blur-sm ${
                              categoriaSelecionada === null
                                ? "bg-white text-black"
                                : "border border-white/15 bg-black/35 text-white/85 hover:bg-black/50"
                            }`}
                          >
                            Todos
                          </button>
                          {opcoesCategoria.map((cat) => (
                            <button
                              key={cat.valor}
                              type="button"
                              onClick={() => setCategoriaSelecionada(cat.valor)}
                              className={`shrink-0 cursor-pointer rounded-full px-3 py-1.5 text-[11px] font-medium transition backdrop-blur-sm ${
                                categoriaSelecionada === cat.valor
                                  ? "bg-white text-black"
                                  : "border border-white/15 bg-black/35 text-white/85 hover:bg-black/50"
                              }`}
                            >
                              {cat.rotulo}
                            </button>
                          ))}
                        </div>
                      ) : undefined
                    }
                  />
                </section>
              );
            })}
          </div>
          </div>

          {itemAtual ? (
            <aside
              aria-label={`Detalhes de ${itemAtual.nome}`}
              className={
                estaContido
                  ? "hidden"
                  : "relative hidden h-full w-full flex-col justify-between overflow-hidden bg-[var(--editorial-fundo)] text-[var(--editorial-texto)] lg:flex lg:w-1/2 lg:flex-1"
              }
              style={
                gerarVariaveisCssBottomSheetEditorial(
                  pagina.paletaId,
                  pagina.corPersonalizadaHex,
                  pagina.customizacaoTokens,
                ) as React.CSSProperties
              }
            >
              <button
                type="button"
                onClick={aoFechar}
                aria-label="Fechar"
                className="absolute top-4 right-4 z-10 inline-flex h-9 w-9 cursor-pointer items-center justify-center rounded-full border border-[var(--editorial-borda)] bg-[var(--editorial-bottom-sheet-fechar-fundo)] text-[var(--editorial-bottom-sheet-fechar-texto)] shadow-md backdrop-blur-md transition hover:scale-105 active:scale-95 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--editorial-texto)]"
              >
                <X className="h-4 w-4" aria-hidden="true" />
              </button>
              <div className="flex-1 overflow-y-auto p-6 pr-14">
                <ConteudoDetalhesItemAcervo item={itemAtual} tipo={tipo} />
              </div>
              <div className="shrink-0 p-5">
                <BotaoCtaItemAcervo
                  pagina={pagina}
                  tipo={tipo}
                  itemId={itemAtual.id}
                  itemNome={itemAtual.nome}
                  configuracaoCta={configuracaoCta}
                  tamanho="padrao"
                />
              </div>
            </aside>
          ) : null}
          </div>
          </div>
        </motion.div>
      ) : null}
    </AnimatePresence>
  );

  return containerPortal ? createPortal(conteudo, containerPortal) : conteudo;
}
