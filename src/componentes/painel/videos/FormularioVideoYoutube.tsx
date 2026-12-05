"use client";

import { useState } from "react";
import { Plus, Save } from "lucide-react";
import { Botao } from "@/componentes/interface/Botao";
import { CampoFormulario } from "@/componentes/interface/CampoFormulario";
import type { OrientacaoVideo, VideoItem } from "@/dominio/objetos-valor/videos/tipos";
import { extrairIdentificadorVideo } from "@/dominio/objetos-valor/videos/registroProvedores";

interface PropriedadesFormularioVideoYoutube {
  readonly videoEdicao?: VideoItem | null;
  readonly aoSalvar: (video: VideoItem) => void;
  readonly aoCancelar?: () => void;
  readonly salvando?: boolean;
}

export function FormularioVideoYoutube({
  videoEdicao = null,
  aoSalvar,
  aoCancelar,
  salvando = false,
}: PropriedadesFormularioVideoYoutube) {
  const [url, setUrl] = useState(videoEdicao?.url ?? "");
  const [titulo, setTitulo] = useState(videoEdicao?.titulo ?? "");
  const [orientacao, setOrientacao] = useState<OrientacaoVideo>(
    videoEdicao?.orientacao ?? "landscape",
  );
  const [erro, setErro] = useState<string | null>(null);

  function lidarComEnvio(evento: React.FormEvent) {
    evento.preventDefault();
    const idExtraido = extrairIdentificadorVideo(url);

    if (!idExtraido) {
      setErro("Informe um link válido do YouTube ou Vimeo.");
      return;
    }

    aoSalvar({
      id: videoEdicao?.id ?? `${idExtraido}-${Date.now()}`,
      url: url.trim(),
      titulo: titulo.trim() || undefined,
      orientacao,
    });

    setUrl("");
    setTitulo("");
    setOrientacao("landscape");
    setErro(null);
  }

  return (
    <form onSubmit={lidarComEnvio} className="space-y-4">
      <CampoFormulario
        className="rounded-lg border-neutral-200 focus:border-mineral-950 focus:ring-neutral-200"
        rotulo="Link do vídeo (YouTube ou Vimeo)"
        placeholder="https://www.youtube.com/watch?v=... ou https://vimeo.com/..."
        value={url}
        onChange={(e) => {
          setUrl(e.target.value);
          if (erro) setErro(null);
        }}
        mensagemErro={erro ?? undefined}
        required
      />

      <CampoFormulario
        className="rounded-lg border-neutral-200 focus:border-mineral-950 focus:ring-neutral-200"
        rotulo="Título do vídeo (opcional)"
        placeholder="Ex: Tour institucional ou Demonstração"
        value={titulo}
        onChange={(e) => setTitulo(e.target.value)}
      />

      <div className="space-y-1.5">
        <span className="block text-xs font-medium text-mineral-700">
          Orientação do vídeo
        </span>
        <div className="grid grid-cols-2 gap-2">
          {(
            [
              { valor: "landscape", rotulo: "Horizontal (16:9)" },
              { valor: "portrait", rotulo: "Vertical (9:16)" },
            ] as const
          ).map((opcao) => {
            const selecionado = orientacao === opcao.valor;
            return (
              <button
                key={opcao.valor}
                type="button"
                onClick={() => setOrientacao(opcao.valor)}
                className={`rounded-lg border px-3 py-2 text-xs font-medium transition-colors ${
                  selecionado
                    ? "border-indigo-600 bg-indigo-50 text-indigo-700"
                    : "border-neutral-200 bg-white text-mineral-700 hover:bg-neutral-50"
                }`}
              >
                {opcao.rotulo}
              </button>
            );
          })}
        </div>
      </div>

      <div className="flex flex-wrap items-center gap-2 pt-2">
        <Botao
          type="submit"
          variante="operacional_primario"
          tamanho="compacto"
          disabled={salvando}
          className="gap-2 rounded-lg bg-indigo-600 text-white hover:bg-indigo-700 shadow-2xs"
        >
          {videoEdicao ? (
            <Save className="h-4 w-4" aria-hidden="true" />
          ) : (
            <Plus className="h-4 w-4" aria-hidden="true" />
          )}
          <span>{videoEdicao ? "Salvar alterações" : "Adicionar vídeo"}</span>
        </Botao>

        {aoCancelar ? (
          <Botao
            type="button"
            variante="fantasma"
            tamanho="compacto"
            disabled={salvando}
            onClick={aoCancelar}
          >
            Cancelar
          </Botao>
        ) : null}
      </div>
    </form>
  );
}
