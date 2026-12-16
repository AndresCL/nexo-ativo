"use client";

import Image from "next/image";
import { useRef, useState } from "react";
import { ArrowLeft, ArrowRight, ChevronDown, Film, Loader2, Sparkles, Star, Trash2 } from "lucide-react";
import {
  obterUrlCapaMidiaItem,
  type MidiaItemCatalogo,
} from "@/dominio/entidades/catalogoConteudo";
import { deveIgnorarOtimizadorImagem } from "@/dominio/entidades/paginaPublicada";
import type { ServicoCatalogoConteudoPorta } from "@/aplicacao/portas/portasCatalogoConteudo";
import { Botao } from "@/componentes/interface/Botao";
import { CampoUploadMidiaStorage } from "@/componentes/painel/editor/CampoUploadMidiaStorage";
import { SeletorPontoFocalMidia } from "@/componentes/painel/editor/SeletorPontoFocalMidia";
import { prepararVideoCatalogoParaUpload } from "@/utilitarios/otimizarMidiaCatalogo";

const IMAGENS_TESTE_PADRAO: readonly MidiaItemCatalogo[] = [
  {
    url: "https://images.unsplash.com/photo-1600585154340-be6161a56a0c?auto=format&fit=crop&w=1200&q=80",
    textoAlternativo: "Ambiente principal iluminado com acabamento contemporâneo",
    pontoFocal: { xPercentual: 50, yPercentual: 50 },
  },
  {
    url: "https://images.unsplash.com/photo-1600607687939-ce8a6c25118c?auto=format&fit=crop&w=1200&q=80",
    textoAlternativo: "Detalhe arquitetônico e integração de espaços",
    pontoFocal: { xPercentual: 50, yPercentual: 50 },
  },
  {
    url: "https://images.unsplash.com/photo-1600566753376-12c8ab7fb75b?auto=format&fit=crop&w=1200&q=80",
    textoAlternativo: "Vista complementar com mobiliário e materiais naturais",
    pontoFocal: { xPercentual: 50, yPercentual: 50 },
  },
];

export interface PropriedadesEditorListaImagensCatalogo {
  readonly organizacaoId: string;
  readonly rotulo: string;
  readonly imagens: readonly MidiaItemCatalogo[];
  readonly aoAlterarImagens: (imagens: readonly MidiaItemCatalogo[]) => void;
  readonly servicoUpload: ServicoCatalogoConteudoPorta;
  readonly desabilitado?: boolean;
  readonly obrigatorio?: boolean;
  readonly tituloFallback?: string;
  readonly limiteImagens?: number;
  readonly permitirVideos?: boolean;
}

/**
 * Editor reutilizável para gerenciar múltiplas fotos e vídeos de produtos, serviços e portfólio.
 */
export function EditorListaImagensCatalogo({
  organizacaoId,
  rotulo,
  imagens,
  aoAlterarImagens,
  servicoUpload,
  desabilitado = false,
  obrigatorio = false,
  tituloFallback = "Imagem do catálogo",
  limiteImagens = 12,
  permitirVideos = true,
}: PropriedadesEditorListaImagensCatalogo) {
  const [urlNovaImagem, setUrlNovaImagem] = useState("");
  const [statusVideo, setStatusVideo] = useState<string | null>(null);
  const [erroVideo, setErroVideo] = useState<string | null>(null);
  const [indiceArrastado, setIndiceArrastado] = useState<number | null>(null);
  const inputVideoRef = useRef<HTMLInputElement | null>(null);
  const imagemPrincipal = imagens[0];
  const urlCapaPrincipal = obterUrlCapaMidiaItem(imagemPrincipal);

  const aoSelecionarVideo = async (evento: React.ChangeEvent<HTMLInputElement>) => {
    const arquivo = evento.target.files?.[0];
    evento.target.value = "";
    if (!arquivo || imagens.length >= limiteImagens) return;

    setErroVideo(null);
    setStatusVideo("Validando vídeo...");
    try {
      const { arquivoVideo, posterArquivo, duracaoSegundos } =
        await prepararVideoCatalogoParaUpload(arquivo, setStatusVideo);

      setStatusVideo("Enviando vídeo otimizado...");
      const [resultadoVideo, resultadoPoster] = await Promise.all([
        servicoUpload.enviarMidia({
          organizacaoId,
          arquivo: arquivoVideo,
          categoria: "video",
          aoAtualizarProgresso: (pct) => setStatusVideo(`Enviando vídeo (${pct}%)...`),
        }),
        posterArquivo
          ? servicoUpload.enviarMidia({
              organizacaoId,
              arquivo: posterArquivo,
              categoria: "imagem",
            })
          : Promise.resolve(null),
      ]);

      aoAlterarImagens([
        ...imagens,
        {
          url: resultadoVideo.urlPublica,
          tipo: "video",
          ...(resultadoPoster?.urlPublica ? { urlPoster: resultadoPoster.urlPublica } : {}),
          ...(duracaoSegundos > 0 ? { duracaoSegundos } : {}),
          pontoFocal: { xPercentual: 50, yPercentual: 50 },
        },
      ]);
    } catch (erro) {
      setErroVideo(
        erro instanceof Error ? erro.message : "Não foi possível enviar o vídeo.",
      );
    } finally {
      setStatusVideo(null);
    }
  };

  const adicionarImagens = (urls: readonly string[]) => {
    const vagasRestantes = limiteImagens - imagens.length;
    if (vagasRestantes <= 0) return;

    const existentes = new Set(imagens.map((item) => item.url));
    const novas: MidiaItemCatalogo[] = [];

    for (const url of urls) {
      const limpa = url.trim();
      if (!limpa || existentes.has(limpa)) continue;
      existentes.add(limpa);
      novas.push({
        url: limpa,
        pontoFocal: { xPercentual: 50, yPercentual: 50 },
      });
      if (novas.length >= vagasRestantes) break;
    }

    if (novas.length > 0) {
      aoAlterarImagens([...imagens, ...novas]);
    }
    setUrlNovaImagem("");
  };

  const adicionarImagem = (url: string) => {
    adicionarImagens([url]);
  };

  const moverImagem = (indiceOrigem: number, indiceDestino: number) => {
    if (
      indiceOrigem === indiceDestino ||
      indiceOrigem < 0 ||
      indiceDestino < 0 ||
      indiceOrigem >= imagens.length ||
      indiceDestino >= imagens.length
    ) {
      return;
    }
    const reordenadas = [...imagens];
    const [movida] = reordenadas.splice(indiceOrigem, 1);
    if (!movida) return;
    reordenadas.splice(indiceDestino, 0, movida);
    aoAlterarImagens(reordenadas);
  };

  const removerImagem = (indice: number) => {
    const removida = imagens[indice];
    aoAlterarImagens(imagens.filter((_, idx) => idx !== indice));
    if (removida && servicoUpload.excluirMidiaPorUrl) {
      void servicoUpload.excluirMidiaPorUrl(removida.url);
      if (removida.urlPoster) {
        void servicoUpload.excluirMidiaPorUrl(removida.urlPoster);
      }
    }
  };

  const definirComoPrincipal = (indice: number) => {
    if (indice <= 0 || indice >= imagens.length) return;
    const escolhida = imagens[indice];
    if (!escolhida) return;
    const restantes = imagens.filter((_, idx) => idx !== indice);
    aoAlterarImagens([escolhida, ...restantes]);
  };

  const adicionarImagensTeste = () => {
    const existentes = new Set(imagens.map((i) => i.url));
    const novas = IMAGENS_TESTE_PADRAO.filter((i) => !existentes.has(i.url));
    if (novas.length === 0) return;
    aoAlterarImagens([...imagens, ...novas].slice(0, limiteImagens));
  };

  return (
    <div className="space-y-3 rounded-xl border border-marfim-200 bg-marfim-50/50 p-3.5">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <span className="text-xs font-semibold text-mineral-800">
          {rotulo} ({imagens.length}/{limiteImagens})
          {obrigatorio ? <span className="ml-1 text-red-600">*</span> : null}
        </span>
        <Botao
          type="button"
          variante="operacional_secundario"
          tamanho="compacto"
          disabled={desabilitado || imagens.length >= limiteImagens}
          onClick={adicionarImagensTeste}
          className="text-[11px]"
        >
          <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
          Adicionar imagens de teste
        </Botao>
      </div>

      <CampoUploadMidiaStorage
        organizacaoId={organizacaoId}
        rotulo="Adicionar fotos"
        categoria="imagem"
        permitirMultiplos
        maximoArquivos={Math.max(1, limiteImagens - imagens.length)}
        desabilitado={desabilitado || Boolean(statusVideo) || imagens.length >= limiteImagens}
        valorUrl={urlNovaImagem}
        servicoUpload={servicoUpload}
        aoAlterarUrl={(novaUrl) => {
          setUrlNovaImagem(novaUrl);
          if (novaUrl.trim()) {
            adicionarImagem(novaUrl);
          }
        }}
        aoAlterarUrls={adicionarImagens}
      />

      {permitirVideos ? (
        <div className="space-y-1.5">
          <div className="flex flex-wrap items-center gap-2">
            <input
              ref={inputVideoRef}
              type="file"
              accept="video/mp4,video/webm,video/quicktime,.mov"
              className="hidden"
              disabled={desabilitado || Boolean(statusVideo) || imagens.length >= limiteImagens}
              onChange={aoSelecionarVideo}
            />
            <Botao
              type="button"
              variante="operacional_secundario"
              tamanho="compacto"
              disabled={desabilitado || Boolean(statusVideo) || imagens.length >= limiteImagens}
              onClick={() => inputVideoRef.current?.click()}
              className="text-xs"
            >
              {statusVideo ? (
                <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden="true" />
              ) : (
                <Film className="h-3.5 w-3.5" aria-hidden="true" />
              )}
              {statusVideo ?? "Adicionar vídeo (MP4, WebM ou MOV)"}
            </Botao>
            <span className="text-[11px] text-mineral-500">
              Até 10 MB · máx. 30s (MOV é convertido automaticamente para MP4)
            </span>
          </div>
          {erroVideo ? (
            <p role="alert" className="text-xs font-medium text-red-700">
              {erroVideo}
            </p>
          ) : null}
        </div>
      ) : null}

      {imagens.length > 0 ? (
        <div className="grid grid-cols-3 gap-2 sm:grid-cols-4">
          {imagens.map((item, idx) => (
            <div
              key={item.url}
              draggable={!desabilitado && imagens.length > 1}
              onDragStart={() => setIndiceArrastado(idx)}
              onDragOver={(evento) => {
                if (indiceArrastado !== null && indiceArrastado !== idx) {
                  evento.preventDefault();
                }
              }}
              onDrop={(evento) => {
                evento.preventDefault();
                if (indiceArrastado !== null) {
                  moverImagem(indiceArrastado, idx);
                }
                setIndiceArrastado(null);
              }}
              onDragEnd={() => setIndiceArrastado(null)}
              className={`group relative overflow-hidden rounded-lg border bg-white transition-opacity ${
                indiceArrastado === idx
                  ? "border-mineral-900 opacity-50"
                  : "border-marfim-200"
              } ${!desabilitado && imagens.length > 1 ? "cursor-grab active:cursor-grabbing" : ""}`}
            >
              <div className="relative aspect-[4/3] w-full bg-mineral-100">
                {obterUrlCapaMidiaItem(item) ? (
                  <Image
                    src={obterUrlCapaMidiaItem(item)!}
                    alt={item.textoAlternativo || `${tituloFallback} ${idx + 1}`}
                    fill
                    sizes="120px"
                    unoptimized={deveIgnorarOtimizadorImagem(obterUrlCapaMidiaItem(item)!)}
                    className="object-cover"
                  />
                ) : (
                  <div className="flex h-full w-full items-center justify-center text-mineral-500">
                    <Film className="h-5 w-5" aria-hidden="true" />
                  </div>
                )}
                {item.tipo === "video" ? (
                  <span className="absolute top-1 left-1 inline-flex items-center gap-0.5 rounded bg-black/75 px-1.5 py-0.5 text-[9px] font-semibold text-white">
                    <Film className="h-2.5 w-2.5" aria-hidden="true" />
                    {item.duracaoSegundos ? `${item.duracaoSegundos}s` : "Vídeo"}
                  </span>
                ) : null}
              </div>
              <div className="flex items-center justify-between gap-1 px-1.5 py-1">
                <button
                  type="button"
                  disabled={desabilitado || idx === 0}
                  onClick={() => definirComoPrincipal(idx)}
                  title={idx === 0 ? "Imagem principal" : "Definir como principal"}
                  className="inline-flex items-center gap-0.5 text-[10px] font-medium text-mineral-700 disabled:opacity-50"
                >
                  <Star
                    className={`h-3 w-3 ${idx === 0 ? "fill-amber-400 text-amber-500" : ""}`}
                    aria-hidden="true"
                  />
                  {idx === 0 ? "Principal" : "Capa"}
                </button>
                <div className="flex items-center gap-0.5">
                  {imagens.length > 1 ? (
                    <>
                      <button
                        type="button"
                        disabled={desabilitado || idx === 0}
                        onClick={() => moverImagem(idx, idx - 1)}
                        aria-label={`Mover imagem ${idx + 1} para esquerda`}
                        title="Mover para esquerda"
                        className="rounded p-0.5 text-mineral-500 hover:bg-marfim-100 hover:text-mineral-900 disabled:opacity-30"
                      >
                        <ArrowLeft className="h-3 w-3" aria-hidden="true" />
                      </button>
                      <button
                        type="button"
                        disabled={desabilitado || idx === imagens.length - 1}
                        onClick={() => moverImagem(idx, idx + 1)}
                        aria-label={`Mover imagem ${idx + 1} para direita`}
                        title="Mover para direita"
                        className="rounded p-0.5 text-mineral-500 hover:bg-marfim-100 hover:text-mineral-900 disabled:opacity-30"
                      >
                        <ArrowRight className="h-3 w-3" aria-hidden="true" />
                      </button>
                    </>
                  ) : null}
                  <button
                    type="button"
                    disabled={desabilitado}
                    onClick={() => removerImagem(idx)}
                    aria-label={`Remover imagem ${idx + 1}`}
                    className="rounded p-0.5 text-mineral-500 hover:bg-red-50 hover:text-red-700 disabled:opacity-40"
                  >
                    <Trash2 className="h-3 w-3" aria-hidden="true" />
                  </button>
                </div>
              </div>
            </div>
          ))}
        </div>
      ) : null}

      {imagemPrincipal && urlCapaPrincipal ? (
        <details className="group overflow-hidden rounded-xl border border-marfim-200 bg-white">
          <summary className="flex min-h-11 cursor-pointer list-none items-center justify-between gap-2 px-3.5 py-2.5 text-xs font-semibold text-mineral-700">
            Ajustar enquadramento da mídia principal
            <ChevronDown
              className="h-4 w-4 transition-transform group-open:rotate-180"
              aria-hidden="true"
            />
          </summary>
          <div className="border-t border-marfim-100 p-3">
            <SeletorPontoFocalMidia
              urlImagemVisualizacao={urlCapaPrincipal}
              textoAlternativo={imagemPrincipal.textoAlternativo || tituloFallback}
              pontoFocalDesktop={imagemPrincipal.pontoFocal ?? { xPercentual: 50, yPercentual: 50 }}
              desabilitado={desabilitado}
              aoAlterarPontoFocal={(_disp, coord) => {
                if (!coord) return;
                const atualizada: MidiaItemCatalogo = {
                  ...imagemPrincipal,
                  pontoFocal: coord,
                };
                aoAlterarImagens([atualizada, ...imagens.slice(1)]);
              }}
            />
          </div>
        </details>
      ) : null}
    </div>
  );
}
