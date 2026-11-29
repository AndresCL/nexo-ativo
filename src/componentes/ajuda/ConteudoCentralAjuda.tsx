"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { BookOpen, ChevronRight, Sparkles } from "lucide-react";
import { CampoBuscaCompacto } from "@/componentes/interface/CampoBuscaCompacto";
import { CartaoSuperficie } from "@/componentes/interface/CartaoSuperficie";
import { TextoComDestaqueBusca } from "@/componentes/interface/TextoComDestaqueBusca";
import { TrilhaChipsFiltro, type OpcaoChipFiltro } from "@/componentes/interface/TrilhaChipsFiltro";
import { TODOS_ARTIGOS_AJUDA, buscarArtigoAjudaPorId } from "@/dominio/ajuda/artigos";
import {
  filtrarArtigosAjuda,
  obterArtigosRecomendadosPorRota,
} from "@/dominio/ajuda/buscarArtigosAjuda";
import { CATEGORIAS_AJUDA } from "@/dominio/ajuda/categoriasAjuda";
import type {
  ArtigoAjuda,
  IdentificadorCategoriaAjuda,
  OrigemAjuda,
  RastreadorEventosAjuda,
} from "@/dominio/ajuda/tiposAjuda";
import { rastreadorEventosAjudaGa4 } from "@/infraestrutura/analytics/rastreadorEventosAjudaGa4";
import { VisualizadorArtigoAjuda } from "./VisualizadorArtigoAjuda";

export interface PropriedadesConteudoCentralAjuda {
  readonly origem: OrigemAjuda;
  readonly rotaAtual?: string | null;
  readonly artigoInicialId?: string | null;
  readonly aoNavegarPainel?: () => void;
  readonly rastreador?: RastreadorEventosAjuda;
}

export function ConteudoCentralAjuda({
  origem,
  rotaAtual,
  artigoInicialId,
  aoNavegarPainel,
  rastreador = rastreadorEventosAjudaGa4,
}: PropriedadesConteudoCentralAjuda) {
  const [termoBusca, setTermoBusca] = useState("");
  const [categoriaAtiva, setCategoriaAtiva] = useState<IdentificadorCategoriaAjuda | null>(null);
  const [artigoSelecionadoId, setArtigoSelecionadoId] = useState<string | null>(
    artigoInicialId ?? null,
  );
  const [votosPorArtigo, setVotosPorArtigo] = useState<Record<string, "sim" | "nao">>({});
  const ultimoTermoSemResultadoRef = useRef<string>("");

  const artigoSelecionado = useMemo(
    () => buscarArtigoAjudaPorId(artigoSelecionadoId),
    [artigoSelecionadoId],
  );

  const opcoesCategorias = useMemo<readonly OpcaoChipFiltro[]>(
    () =>
      CATEGORIAS_AJUDA.map((categoria) => ({
        valor: categoria.id,
        rotulo: categoria.rotulo,
      })),
    [],
  );

  const artigosRecomendados = useMemo(
    () => obterArtigosRecomendadosPorRota(TODOS_ARTIGOS_AJUDA, rotaAtual),
    [rotaAtual],
  );

  const artigosFiltrados = useMemo(
    () => filtrarArtigosAjuda(TODOS_ARTIGOS_AJUDA, termoBusca, categoriaAtiva),
    [termoBusca, categoriaAtiva],
  );

  useEffect(() => {
    const termoLimpo = termoBusca.trim();
    if (termoLimpo.length < 3 || artigosFiltrados.length > 0) {
      return;
    }

    const temporizador = window.setTimeout(() => {
      if (ultimoTermoSemResultadoRef.current !== termoLimpo) {
        ultimoTermoSemResultadoRef.current = termoLimpo;
        rastreador.registrarBuscaSemResultado(termoLimpo, origem);
      }
    }, 800);

    return () => window.clearTimeout(temporizador);
  }, [termoBusca, artigosFiltrados.length, origem, rastreador]);

  function abrirArtigo(artigo: ArtigoAjuda) {
    setArtigoSelecionadoId(artigo.id);
    rastreador.registrarVisualizacaoArtigo(artigo.id, origem);
  }

  function registrarFeedback(artigoId: string, ajudou: boolean) {
    if (votosPorArtigo[artigoId]) return;
    setVotosPorArtigo((anterior) => ({
      ...anterior,
      [artigoId]: ajudou ? "sim" : "nao",
    }));
    rastreador.registrarFeedbackArtigo(artigoId, ajudou, origem);
  }

  if (artigoSelecionado) {
    return (
      <VisualizadorArtigoAjuda
        artigo={artigoSelecionado}
        aoVoltar={() => setArtigoSelecionadoId(null)}
        aoNavegarPainel={aoNavegarPainel}
        votoRegistrado={votosPorArtigo[artigoSelecionado.id]}
        aoRegistrarFeedback={(ajudou) => registrarFeedback(artigoSelecionado.id, ajudou)}
      />
    );
  }

  const exibindoBuscaOuFiltro = termoBusca.trim().length > 0 || categoriaAtiva !== null;

  return (
    <div className="flex flex-col gap-5">
      <div className="space-y-3">
        <CampoBuscaCompacto
          valor={termoBusca}
          aoAlterar={setTermoBusca}
          placeholder="Ex.: colocar WhatsApp, foto de capa, horários, QR Code..."
          ariaLabel="Buscar na central de ajuda"
          className="border-marfim-200 bg-white"
        />

        <TrilhaChipsFiltro
          opcoes={opcoesCategorias}
          selecionado={categoriaAtiva}
          aoSelecionar={(valor) =>
            setCategoriaAtiva(valor as IdentificadorCategoriaAjuda | null)
          }
          rotuloTodos="Todos os guias"
          ariaLabel="Filtrar guias por assunto"
        />
      </div>

      {!exibindoBuscaOuFiltro && artigosRecomendados.length > 0 ? (
        <section aria-label="Guias recomendados" className="space-y-2.5">
          <div className="flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-mineral-500">
            <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
            <span>
              {rotaAtual ? "Recomendado para esta tela" : "Comece por aqui"}
            </span>
          </div>
          <div className="grid gap-2.5 sm:grid-cols-2">
            {artigosRecomendados.slice(0, 4).map((artigo) => (
              <button
                key={artigo.id}
                type="button"
                onClick={() => abrirArtigo(artigo)}
                className="group text-left"
              >
                <CartaoSuperficie
                  preenchimento="compacto"
                  className="flex h-full items-start justify-between gap-2 bg-white transition-colors group-hover:border-mineral-400"
                >
                  <div className="space-y-1">
                    <h3 className="text-sm font-semibold text-mineral-950 group-hover:text-indigo-950">
                      {artigo.titulo}
                    </h3>
                    <p className="line-clamp-2 text-xs text-mineral-600">{artigo.resumo}</p>
                  </div>
                  <ChevronRight
                    className="mt-0.5 h-4 w-4 shrink-0 text-mineral-400 transition-transform group-hover:translate-x-0.5 group-hover:text-mineral-900"
                    aria-hidden="true"
                  />
                </CartaoSuperficie>
              </button>
            ))}
          </div>
        </section>
      ) : null}

      <section aria-label="Lista de guias" className="space-y-2.5">
        <div className="flex items-center justify-between text-xs font-semibold uppercase tracking-wider text-mineral-500">
          <span className="inline-flex items-center gap-1.5">
            <BookOpen className="h-3.5 w-3.5" aria-hidden="true" />
            <span>
              {exibindoBuscaOuFiltro
                ? `Resultados (${artigosFiltrados.length})`
                : "Todos os tutoriais passo a passo"}
            </span>
          </span>
        </div>

        {artigosFiltrados.length === 0 ? (
          <CartaoSuperficie preenchimento="padrao" className="bg-white text-center space-y-1.5">
            <p className="text-sm font-semibold text-mineral-900">
              Não encontramos um guia para &ldquo;{termoBusca}&rdquo;
            </p>
            <p className="text-xs text-mineral-600">
              Tente palavras mais simples como &ldquo;foto&rdquo;, &ldquo;WhatsApp&rdquo;,
              &ldquo;agenda&rdquo; ou &ldquo;link&rdquo;.
            </p>
          </CartaoSuperficie>
        ) : (
          <div className="flex flex-col gap-2">
            {artigosFiltrados.map((artigo) => (
              <button
                key={artigo.id}
                type="button"
                onClick={() => abrirArtigo(artigo)}
                className="group text-left"
              >
                <CartaoSuperficie
                  preenchimento="compacto"
                  className="flex items-center justify-between gap-3 bg-white transition-colors group-hover:border-mineral-400"
                >
                  <div className="min-w-0 space-y-0.5">
                    <h3 className="text-sm font-semibold text-mineral-950">
                      <TextoComDestaqueBusca texto={artigo.titulo} termo={termoBusca} />
                    </h3>
                    <p className="line-clamp-2 text-xs text-mineral-600">
                      <TextoComDestaqueBusca texto={artigo.resumo} termo={termoBusca} />
                    </p>
                  </div>
                  <ChevronRight
                    className="h-4 w-4 shrink-0 text-mineral-400 transition-transform group-hover:translate-x-0.5 group-hover:text-mineral-900"
                    aria-hidden="true"
                  />
                </CartaoSuperficie>
              </button>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}

