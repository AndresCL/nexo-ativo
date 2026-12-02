"use client";

import Image from "next/image";
import { useCallback, useEffect, useRef, useState } from "react";
import { Pause, Play } from "lucide-react";
import {
  obterUrlCapaMidiaItem,
  type MidiaItemCatalogo,
} from "@/dominio/entidades/catalogoConteudo";

const DURACAO_FOTO_MS = 5000;

export interface PropriedadesSlideMidiaHorizontalItem {
  readonly midias: readonly MidiaItemCatalogo[];
  readonly tituloItem: string;
  readonly ativo: boolean;
  readonly manterVideoMontado?: boolean;
  readonly pausadoExternamente: boolean;
  readonly mudo: boolean;
  readonly aoAlterarIndiceMidia?: (indice: number) => void;
  readonly aoAtualizarProgresso?: (progresso: number) => void;
}

export function SlideMidiaHorizontalItem({
  midias,
  tituloItem,
  ativo,
  manterVideoMontado = false,
  pausadoExternamente,
  mudo,
  aoAlterarIndiceMidia,
  aoAtualizarProgresso,
}: PropriedadesSlideMidiaHorizontalItem) {
  const trilhaRef = useRef<HTMLDivElement | null>(null);
  const videoRefs = useRef<Map<number, HTMLVideoElement>>(new Map());
  const [indiceSlide, setIndiceSlide] = useState(0);
  const [pausadoManualmente, setPausadoManualmente] = useState(false);
  const [erroVideoIndices, setErroVideoIndices] = useState<ReadonlySet<number>>(new Set());
  const [videoProntoIndices, setVideoProntoIndices] = useState<ReadonlySet<number>>(new Set());
  const [videoAtivadoIndices, setVideoAtivadoIndices] = useState<ReadonlySet<number>>(new Set());

  const chaveMidias = midias.map((m) => m.url).join("|");
  const midiaAtual = midias[indiceSlide];
  const slideAtualEhVideo =
    midiaAtual?.tipo === "video" && !erroVideoIndices.has(indiceSlide);

  const avancarParaProximoSlide = useCallback(() => {
    if (midias.length === 0) return;
    if (midias.length === 1) {
      aoAtualizarProgresso?.(0);
      const video = videoRefs.current.get(0);
      if (video) {
        video.currentTime = 0;
        void video.play().catch(() => {});
      }
      return;
    }
    const proximo = (indiceSlide + 1) % midias.length;
    setIndiceSlide(proximo);
    setPausadoManualmente(false);
    aoAtualizarProgresso?.(0);
    const el = trilhaRef.current;
    if (el) {
      el.scrollTo({
        left: proximo * el.clientWidth,
        behavior: proximo === 0 ? "instant" : "smooth",
      });
    }
  }, [indiceSlide, midias.length, aoAtualizarProgresso]);

  useEffect(() => {
    setIndiceSlide(0);
    setPausadoManualmente(false);
    setVideoProntoIndices(new Set());
    setVideoAtivadoIndices(new Set());
    if (trilhaRef.current) {
      trilhaRef.current.scrollTo({ left: 0, behavior: "instant" });
    }
  }, [chaveMidias]);

  useEffect(() => {
    if (!ativo || !slideAtualEhVideo) return;
    setVideoAtivadoIndices((prev) => {
      if (prev.has(indiceSlide)) return prev;
      const proximo = new Set(prev);
      proximo.add(indiceSlide);
      return proximo;
    });
  }, [ativo, slideAtualEhVideo, indiceSlide]);

  useEffect(() => {
    aoAlterarIndiceMidia?.(indiceSlide);
    aoAtualizarProgresso?.(0);
  }, [indiceSlide, aoAlterarIndiceMidia, aoAtualizarProgresso]);

  useEffect(() => {
    videoRefs.current.forEach((video, idx) => {
      const deveTocar = ativo && idx === indiceSlide && !pausadoExternamente && !pausadoManualmente;
      video.muted = mudo;
      if (deveTocar) {
        void video.play().catch(() => {});
      } else {
        video.pause();
      }
    });
  }, [ativo, indiceSlide, pausadoExternamente, pausadoManualmente, mudo]);

  // Progresso suave a 60fps (vídeo via currentTime/duration ou foto via timer de 5s)
  useEffect(() => {
    if (!ativo || pausadoExternamente || pausadoManualmente || midias.length === 0) {
      return;
    }
    let frameId = 0;

    if (slideAtualEhVideo) {
      const atualizarVideo = () => {
        const video = videoRefs.current.get(indiceSlide);
        if (video && video.duration > 0) {
          aoAtualizarProgresso?.(Math.min(1, video.currentTime / video.duration));
        }
        frameId = requestAnimationFrame(atualizarVideo);
      };
      frameId = requestAnimationFrame(atualizarVideo);
      return () => cancelAnimationFrame(frameId);
    }

    const inicio = performance.now();
    const atualizarFoto = (agora: number) => {
      const fracao = Math.min(1, (agora - inicio) / DURACAO_FOTO_MS);
      aoAtualizarProgresso?.(fracao);
      if (fracao >= 1) {
        avancarParaProximoSlide();
        return;
      }
      frameId = requestAnimationFrame(atualizarFoto);
    };

    frameId = requestAnimationFrame(atualizarFoto);
    return () => cancelAnimationFrame(frameId);
  }, [
    ativo,
    slideAtualEhVideo,
    pausadoExternamente,
    pausadoManualmente,
    midias.length,
    indiceSlide,
    aoAtualizarProgresso,
    avancarParaProximoSlide,
  ]);

  const aoRolarHorizontal = () => {
    const el = trilhaRef.current;
    if (!el || el.clientWidth === 0) return;
    const novoIndice = Math.round(el.scrollLeft / el.clientWidth);
    if (novoIndice !== indiceSlide) {
      setIndiceSlide(novoIndice);
      setPausadoManualmente(false);
    }
  };

  if (midias.length === 0) {
    return (
      <div className="flex h-full w-full items-center justify-center bg-neutral-950 text-sm text-white/50">
        Sem mídia cadastrada
      </div>
    );
  }

  return (
    <div
      ref={trilhaRef}
      onScroll={aoRolarHorizontal}
      className="flex h-full w-full snap-x snap-mandatory overflow-x-auto overscroll-x-contain [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
    >
      {midias.map((midia, idx) => {
        const ehVideo = midia.tipo === "video" && !erroVideoIndices.has(idx);
        const urlPoster = obterUrlCapaMidiaItem(midia);
        const pontoX = midia.pontoFocal?.xPercentual ?? 50;
        const pontoY = midia.pontoFocal?.yPercentual ?? 50;
        const estiloPosicao = { objectPosition: `${pontoX}% ${pontoY}%` };
        const mostrarVideoAtivo =
          ehVideo &&
          idx === indiceSlide &&
          (ativo || (manterVideoMontado && videoAtivadoIndices.has(idx)));

        return (
          <div
            key={`${midia.url}-${idx}`}
            className="relative h-full w-full shrink-0 snap-center overflow-hidden bg-neutral-950"
            onClick={() => {
              if (ehVideo) setPausadoManualmente((atual) => !atual);
            }}
          >
            {urlPoster ? (
              <Image
                src={urlPoster}
                alt={midia.textoAlternativo || tituloItem}
                fill
                sizes="100vw"
                unoptimized
                decoding="async"
                style={estiloPosicao}
                className="object-cover"
              />
            ) : !mostrarVideoAtivo ? (
              <div className="flex h-full w-full items-center justify-center text-white/40">
                <Play className="h-10 w-10" aria-hidden="true" />
              </div>
            ) : null}

            {mostrarVideoAtivo ? (
              <video
                ref={(el) => {
                  if (el) videoRefs.current.set(idx, el);
                  else videoRefs.current.delete(idx);
                }}
                src={midia.url}
                poster={urlPoster}
                muted={mudo}
                playsInline
                autoPlay
                preload="auto"
                style={estiloPosicao}
                onPlaying={() => {
                  setVideoProntoIndices((prev) => {
                    if (prev.has(idx)) return prev;
                    const proximo = new Set(prev);
                    proximo.add(idx);
                    return proximo;
                  });
                }}
                onEnded={avancarParaProximoSlide}
                onError={() => {
                  setErroVideoIndices((prev) => new Set(prev).add(idx));
                }}
                className={`absolute inset-0 h-full w-full object-cover transition-opacity duration-200 ${
                  videoProntoIndices.has(idx) || !urlPoster ? "opacity-100" : "opacity-0"
                }`}
              />
            ) : null}

            {ehVideo && pausadoManualmente ? (
              <div className="pointer-events-none absolute inset-0 flex items-center justify-center">
                <span className="inline-flex h-14 w-14 items-center justify-center rounded-full bg-black/45 text-white backdrop-blur-sm">
                  <Pause className="h-6 w-6" aria-hidden="true" />
                </span>
              </div>
            ) : null}
          </div>
        );
      })}
    </div>
  );
}

