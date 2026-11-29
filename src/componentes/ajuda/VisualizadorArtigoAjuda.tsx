"use client";

import Link from "next/link";
import { ArrowLeft, ArrowUpRight, CheckCircle2, Lightbulb, ThumbsDown, ThumbsUp } from "lucide-react";
import { Botao } from "@/componentes/interface/Botao";
import { CartaoSuperficie } from "@/componentes/interface/CartaoSuperficie";
import type { ArtigoAjuda } from "@/dominio/ajuda/tiposAjuda";

export interface PropriedadesVisualizadorArtigoAjuda {
  readonly artigo: ArtigoAjuda;
  readonly aoVoltar: () => void;
  readonly aoNavegarPainel?: () => void;
  readonly votoRegistrado?: "sim" | "nao";
  readonly aoRegistrarFeedback: (ajudou: boolean) => void;
  readonly exibirBotaoPainel?: boolean;
}

export function VisualizadorArtigoAjuda({
  artigo,
  aoVoltar,
  aoNavegarPainel,
  votoRegistrado,
  aoRegistrarFeedback,
  exibirBotaoPainel = true,
}: PropriedadesVisualizadorArtigoAjuda) {
  return (
    <div className="flex flex-col gap-5">
      <div className="flex items-center justify-between gap-2">
        <Botao variante="fantasma" tamanho="compacto" onClick={aoVoltar} className="-ml-2">
          <ArrowLeft className="h-4 w-4" aria-hidden="true" />
          <span>Voltar aos guias</span>
        </Botao>
        <span className="text-xs text-mineral-500">
          Leitura de {artigo.tempoLeituraMinutos} min
        </span>
      </div>

      <div className="space-y-2">
        <h2 className="text-lg font-bold tracking-tight text-mineral-950 sm:text-xl">
          {artigo.titulo}
        </h2>
        <p className="text-sm leading-relaxed text-mineral-600">{artigo.resumo}</p>
      </div>

      {artigo.urlVideoYoutube ? (
        <div className="overflow-hidden rounded-xl border border-marfim-200 bg-mineral-950 aspect-video">
          <iframe
            src={artigo.urlVideoYoutube}
            title={`Vídeo tutorial: ${artigo.titulo}`}
            className="h-full w-full"
            allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
            allowFullScreen
          />
        </div>
      ) : null}

      <ol className="flex flex-col gap-3">
        {artigo.passos.map((passo, indice) => (
          <li key={passo.titulo}>
            <CartaoSuperficie preenchimento="compacto" className="flex gap-3 bg-white">
              <span
                aria-hidden="true"
                className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-mineral-950 text-xs font-semibold text-white"
              >
                {indice + 1}
              </span>
              <div className="min-w-0 space-y-1">
                <h3 className="text-sm font-semibold text-mineral-950">{passo.titulo}</h3>
                <p className="text-xs leading-relaxed text-mineral-600 sm:text-sm">
                  {passo.detalhe}
                </p>
              </div>
            </CartaoSuperficie>
          </li>
        ))}
      </ol>

      {artigo.dicas && artigo.dicas.length > 0 ? (
        <div className="rounded-xl border border-amber-200/80 bg-amber-50/70 p-4 space-y-2">
          <div className="flex items-center gap-2 text-xs font-semibold text-amber-900">
            <Lightbulb className="h-4 w-4 shrink-0" aria-hidden="true" />
            <span>Dica prática</span>
          </div>
          <ul className="space-y-1 text-xs leading-relaxed text-amber-950/90">
            {artigo.dicas.map((dica) => (
              <li key={dica}>{dica}</li>
            ))}
          </ul>
        </div>
      ) : null}

      {exibirBotaoPainel && artigo.caminhoAcaoPainel ? (
        <div>
          <Link
            href={artigo.caminhoAcaoPainel}
            onClick={aoNavegarPainel}
            className="inline-flex items-center gap-2 rounded-xl bg-mineral-950 px-4 py-2.5 text-sm font-medium text-white transition-colors hover:bg-mineral-800"
          >
            <span>{artigo.rotuloAcaoPainel ?? "Abrir no painel"}</span>
            <ArrowUpRight className="h-4 w-4" aria-hidden="true" />
          </Link>
        </div>
      ) : null}

      <div className="border-t border-marfim-200 pt-4">
        {votoRegistrado ? (
          <p className="inline-flex items-center gap-2 text-xs font-medium text-emerald-700">
            <CheckCircle2 className="h-4 w-4 shrink-0" aria-hidden="true" />
            <span>Obrigado pelo retorno! Usamos isso para melhorar os guias.</span>
          </p>
        ) : (
          <div className="flex flex-wrap items-center justify-between gap-3">
            <span className="text-xs font-medium text-mineral-600">Este guia ajudou você?</span>
            <div className="flex items-center gap-2">
              <Botao
                variante="operacional_secundario"
                tamanho="compacto"
                onClick={() => aoRegistrarFeedback(true)}
              >
                <ThumbsUp className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Sim</span>
              </Botao>
              <Botao
                variante="operacional_secundario"
                tamanho="compacto"
                onClick={() => aoRegistrarFeedback(false)}
              >
                <ThumbsDown className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Não</span>
              </Botao>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
