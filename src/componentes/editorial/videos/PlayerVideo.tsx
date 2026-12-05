"use client";

import Image from "next/image";
import { Play } from "lucide-react";
import type { MidiaVideoResolvida } from "@/dominio/objetos-valor/videos/tipos";

interface PropriedadesPlayerVideo {
  readonly midia: MidiaVideoResolvida;
  readonly titulo: string;
  readonly estaTocando: boolean;
  readonly aoIniciarReproducao: () => void;
}

export function PlayerVideo({
  midia,
  titulo,
  estaTocando,
  aoIniciarReproducao,
}: PropriedadesPlayerVideo) {
  const renderizarIframe = midia.tipo === "iframe" && (estaTocando || midia.urlThumbnail === null);

  if (renderizarIframe) {
    return (
      <iframe
        src={midia.urlEmbed}
        title={titulo}
        className="h-full w-full"
        loading="lazy"
        referrerPolicy="strict-origin-when-cross-origin"
        allow="autoplay; fullscreen; picture-in-picture; clipboard-write; encrypted-media; web-share"
        allowFullScreen
      />
    );
  }

  if (estaTocando && midia.tipo === "video_direto") {
    return (
      <video
        src={midia.urlArquivo}
        title={titulo}
        className="h-full w-full"
        controls
        autoPlay
        playsInline
      />
    );
  }

  return (
    <button
      type="button"
      onClick={aoIniciarReproducao}
      aria-label={`Reproduzir ${titulo}`}
      className="group relative h-full w-full cursor-pointer focus:outline-hidden"
    >
      {midia.urlThumbnail ? (
        <Image
          src={midia.urlThumbnail}
          alt=""
          fill
          sizes="(max-width: 640px) 85vw, 600px"
          unoptimized
          className="object-cover transition-transform duration-500 group-hover:scale-105"
        />
      ) : (
        <div className="h-full w-full bg-stone-900" />
      )}

      <div className="absolute inset-0 bg-black/25 transition-colors group-hover:bg-black/15" />

      <div className="absolute inset-0 flex items-center justify-center">
        <span className="flex h-12 w-12 items-center justify-center rounded-full border border-white/40 bg-black/60 text-white shadow-lg backdrop-blur-xs transition-transform duration-300 group-hover:scale-110 group-active:scale-95">
          <Play className="ml-0.5 h-5 w-5 fill-white stroke-none" aria-hidden="true" />
        </span>
      </div>
    </button>
  );
}

