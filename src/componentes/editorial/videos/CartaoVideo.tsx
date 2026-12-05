"use client";

import { resolverMidiaVideo } from "@/dominio/objetos-valor/videos/registroProvedores";
import type { OrientacaoVideo, VideoItem } from "@/dominio/objetos-valor/videos/tipos";
import { combinarClasses } from "@/utilitarios/combinarClasses";
import { PlayerVideo } from "./PlayerVideo";

interface PropriedadesCartaoVideo {
  readonly video: VideoItem;
  readonly indice: number;
  readonly autoplay?: boolean;
  readonly larguraCheia?: boolean;
  readonly orientacao?: OrientacaoVideo;
  readonly estaTocando: boolean;
  readonly aoIniciarReproducao: () => void;
}

export function CartaoVideo({
  video,
  indice,
  autoplay,
  larguraCheia = false,
  orientacao = "landscape",
  estaTocando,
  aoIniciarReproducao,
}: PropriedadesCartaoVideo) {
  const midia = resolverMidiaVideo(video.url, {
    autoplay: autoplay || estaTocando,
  });

  if (!midia) return null;

  const rotuloTitulo = video.titulo || `Vídeo ${indice + 1}`;
  const orientacaoEfetiva = video.orientacao ?? orientacao;
  const ehPortrait = orientacaoEfetiva === "portrait";

  return (
    <article
      role="group"
      aria-roledescription="slide"
      aria-label={rotuloTitulo}
      className={combinarClasses(
        "space-y-1.5 transition-all select-none",
        larguraCheia
          ? ehPortrait
            ? "mx-auto w-full max-w-[280px]"
            : "w-full"
          : ehPortrait
            ? "w-[58%] sm:w-[240px] shrink-0 snap-start"
            : "w-[82%] sm:w-[85%] shrink-0 snap-start",
      )}
    >
      <div
        className={combinarClasses(
          "relative w-full overflow-hidden rounded-2xl border border-[var(--editorial-borda)] bg-black shadow-md",
          ehPortrait ? "aspect-[9/16]" : "aspect-video",
        )}
      >
        <PlayerVideo
          midia={midia}
          titulo={rotuloTitulo}
          estaTocando={estaTocando}
          aoIniciarReproducao={aoIniciarReproducao}
        />
      </div>

      {video.titulo ? (
        <p className="line-clamp-1 px-1 text-xs font-medium text-texto-secundario">
          {video.titulo}
        </p>
      ) : null}
    </article>
  );
}

