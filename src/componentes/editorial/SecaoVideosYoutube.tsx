"use client";

import { useState } from "react";
import { resolverMidiaVideo } from "@/dominio/objetos-valor/videos/registroProvedores";
import type {
  ModoExibicaoVideos,
  OrientacaoVideo,
  VideoItem,
} from "@/dominio/objetos-valor/videos/tipos";
import { CartaoVideo } from "./videos/CartaoVideo";

interface PropriedadesSecaoVideosYoutube {
  readonly videos: readonly VideoItem[];
  readonly modoExibicao?: ModoExibicaoVideos;
  readonly orientacao?: OrientacaoVideo;
  readonly autoplay?: boolean;
  readonly tituloSecao?: string;
}

export function SecaoVideosYoutube({
  videos,
  modoExibicao = "carrossel",
  orientacao = "landscape",
  autoplay = false,
  tituloSecao,
}: PropriedadesSecaoVideosYoutube) {
  const [videoEmReproducaoId, setVideoEmReproducaoId] = useState<string | null>(null);

  const videosValidos = videos.filter((v) => resolverMidiaVideo(v.url) !== null);
  if (videosValidos.length === 0) return null;

  const ehModoFila = modoExibicao === "fila" || videosValidos.length === 1;

  return (
    <section className="w-full space-y-3" aria-label={tituloSecao || "Vídeos"}>
      {tituloSecao ? (
        <h2 className="px-1 text-sm font-semibold tracking-tight text-texto-primario">
          {tituloSecao}
        </h2>
      ) : null}

      {ehModoFila ? (
        <div className="space-y-4">
          {videosValidos.map((video, indice) => (
            <CartaoVideo
              key={video.id}
              video={video}
              indice={indice}
              autoplay={autoplay}
              larguraCheia
              orientacao={orientacao}
              estaTocando={videoEmReproducaoId === video.id}
              aoIniciarReproducao={() => setVideoEmReproducaoId(video.id)}
            />
          ))}
        </div>
      ) : (
        <div
          role="region"
          aria-roledescription="carrossel"
          aria-label="Carrossel de vídeos"
          style={{ scrollbarWidth: "none", msOverflowStyle: "none" }}
          className="flex snap-x snap-mandatory gap-3 overflow-x-auto pb-1.5 pt-0.5 focus-visible:outline-2 focus-visible:outline-offset-2 [&::-webkit-scrollbar]:hidden"
        >
          {videosValidos.map((video, indice) => (
            <CartaoVideo
              key={video.id}
              video={video}
              indice={indice}
              autoplay={autoplay}
              larguraCheia={false}
              orientacao={orientacao}
              estaTocando={videoEmReproducaoId === video.id}
              aoIniciarReproducao={() => setVideoEmReproducaoId(video.id)}
            />
          ))}
        </div>
      )}
    </section>
  );
}
