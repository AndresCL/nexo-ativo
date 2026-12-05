"use client";

import { useEffect, useState } from "react";
import { Check, Video } from "lucide-react";
import { resolverMidiaVideo } from "@/dominio/objetos-valor/videos/registroProvedores";
import type { VideoItem } from "@/dominio/objetos-valor/videos/tipos";
import { carregarConfiguracaoVideos } from "@/infraestrutura/painel/servicoVideosYoutubeCliente";

interface PropriedadesSeletorVideosExperiencia {
  readonly organizacaoId: string;
  readonly videoIdsSelecionados: readonly string[];
  readonly aoAlterar: (videoIds: readonly string[]) => void;
}

export function SeletorVideosExperiencia({
  organizacaoId,
  videoIdsSelecionados,
  aoAlterar,
}: PropriedadesSeletorVideosExperiencia) {
  const [videos, setVideos] = useState<readonly VideoItem[]>([]);
  const [carregando, setCarregando] = useState(true);

  useEffect(() => {
    let ativo = true;
    setCarregando(true);
    carregarConfiguracaoVideos(organizacaoId)
      .then((config) => {
        if (ativo) setVideos(config.videos ?? []);
      })
      .catch(() => {
        if (ativo) setVideos([]);
      })
      .finally(() => {
        if (ativo) setCarregando(false);
      });

    return () => {
      ativo = false;
    };
  }, [organizacaoId]);

  function alternarVideo(id: string) {
    const jaSelecionado = videoIdsSelecionados.includes(id);
    if (jaSelecionado) {
      aoAlterar(videoIdsSelecionados.filter((item) => item !== id));
    } else {
      aoAlterar([...videoIdsSelecionados, id]);
    }
  }

  if (carregando) {
    return (
      <div className="rounded-xl border border-neutral-200 bg-neutral-50 p-3 text-xs text-mineral-500">
        Carregando vídeos da biblioteca...
      </div>
    );
  }

  if (videos.length === 0) {
    return (
      <div className="rounded-xl border border-neutral-200 bg-neutral-50 p-3 text-xs text-mineral-500">
        Nenhum vídeo cadastrado ainda. Adicione vídeos na aba Vídeos.
      </div>
    );
  }

  return (
    <div className="space-y-2 rounded-xl border border-neutral-200 bg-neutral-50/70 p-3">
      <div className="flex items-center justify-between gap-2">
        <span className="text-[11px] font-semibold tracking-wider text-mineral-700 uppercase">
          Vídeos nesta experiência
        </span>
        <span className="text-[11px] text-mineral-500">
          {videoIdsSelecionados.length === 0
            ? "Todos os vídeos"
            : `${videoIdsSelecionados.length} selecionado(s)`}
        </span>
      </div>

      <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
        {videos.map((video, indice) => {
          const midia = resolverMidiaVideo(video.url);
          const selecionado = videoIdsSelecionados.includes(video.id);
          const rotulo = video.titulo || `Vídeo ${indice + 1}`;
          const badgeOrientacao = video.orientacao === "portrait" ? "9:16" : "16:9";

          return (
            <button
              key={video.id}
              type="button"
              onClick={() => alternarVideo(video.id)}
              className={`group relative flex flex-col overflow-hidden rounded-lg border text-left transition-all ${
                selecionado
                  ? "border-indigo-600 bg-indigo-50/60 ring-1 ring-indigo-600"
                  : "border-neutral-200 bg-white hover:border-neutral-300"
              }`}
            >
              <div className="relative aspect-video w-full overflow-hidden bg-stone-900">
                {midia?.urlThumbnail ? (
                  <img
                    src={midia.urlThumbnail}
                    alt={rotulo}
                    className="h-full w-full object-cover"
                    loading="lazy"
                  />
                ) : midia?.tipo === "iframe" ? (
                  <iframe
                    src={midia.urlEmbed}
                    title={rotulo}
                    className="pointer-events-none h-full w-full"
                    loading="lazy"
                    referrerPolicy="strict-origin-when-cross-origin"
                  />
                ) : (
                  <div className="flex h-full w-full items-center justify-center text-white/70">
                    <Video className="h-5 w-5" aria-hidden="true" />
                  </div>
                )}

                <span className="absolute bottom-1 left-1 rounded bg-black/70 px-1.5 py-0.5 text-[10px] font-medium text-white">
                  {badgeOrientacao}
                </span>

                <span
                  className={`absolute top-1.5 right-1.5 flex h-5 w-5 items-center justify-center rounded-full border transition-colors ${
                    selecionado
                      ? "border-indigo-600 bg-indigo-600 text-white"
                      : "border-white/80 bg-black/40 text-transparent"
                  }`}
                >
                  <Check className="h-3 w-3" aria-hidden="true" />
                </span>
              </div>

              <span className="line-clamp-1 px-2 py-1.5 text-[11px] font-medium text-mineral-800">
                {rotulo}
              </span>
            </button>
          );
        })}
      </div>
    </div>
  );
}
