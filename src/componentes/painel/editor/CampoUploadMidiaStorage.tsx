"use client";

import { notificar } from "@/componentes/interface/notificacoes/notificar";

import { useId, useRef, useState, type ChangeEvent } from "react";
import { Trash2, Upload } from "lucide-react";
import type { PortaUploadMidiaEditorial } from "@/aplicacao/portas/portasEditorAparencia";
import {
  TIPOS_MIME_IMAGEM_PERMITIDOS,
  TIPOS_MIME_VIDEO_PERMITIDOS,
} from "@/dominio/entidades/rascunhoConfiguracaoPagina";
import { Botao } from "@/componentes/interface/Botao";

export interface PropriedadesCampoUploadMidiaStorage {
  readonly organizacaoId: string;
  readonly rotulo: string;
  readonly textoAuxiliar?: string;
  readonly categoria: "imagem" | "video";
  readonly valorUrl: string;
  readonly obrigatorio?: boolean;
  readonly desabilitado?: boolean;
  readonly permitirMultiplos?: boolean;
  readonly maximoArquivos?: number;
  readonly servicoUpload: PortaUploadMidiaEditorial;
  readonly aoAlterarUrl: (novaUrl: string) => void;
  readonly aoAlterarUrls?: (novasUrls: readonly string[]) => void;
}

export function CampoUploadMidiaStorage({
  organizacaoId,
  rotulo,
  textoAuxiliar,
  categoria,
  valorUrl,
  obrigatorio = false,
  desabilitado = false,
  permitirMultiplos = false,
  maximoArquivos,
  servicoUpload,
  aoAlterarUrl,
  aoAlterarUrls,
}: PropriedadesCampoUploadMidiaStorage) {
  const idBase = useId();
  const idCampoTexto = `${idBase}-url`;
  const idEntradaArquivo = `${idBase}-arquivo`;
  const referenciaEntradaArquivo = useRef<HTMLInputElement | null>(null);

  const [enviando, setEnviando] = useState(false);
  const [progressoPercentual, setProgressoPercentual] = useState<number>(0);
  const [rotuloProgresso, setRotuloProgresso] = useState<string>("");

  const tiposAceitos =
    categoria === "video"
      ? TIPOS_MIME_VIDEO_PERMITIDOS.join(",")
      : TIPOS_MIME_IMAGEM_PERMITIDOS.join(",");

  async function aoEscolherArquivo(evento: ChangeEvent<HTMLInputElement>) {
    const listaArquivos = Array.from(evento.target.files ?? []);
    evento.target.value = "";
    if (listaArquivos.length === 0) {
      return;
    }

    const arquivosSelecionados =
      permitirMultiplos && typeof maximoArquivos === "number"
        ? listaArquivos.slice(0, Math.max(0, maximoArquivos))
        : [listaArquivos[0]!];

    if (arquivosSelecionados.length === 0) {
      return;
    }

    if (permitirMultiplos && typeof maximoArquivos === "number" && listaArquivos.length > maximoArquivos) {
      notificar.erro(`Limite de ${maximoArquivos} arquivo(s) restante(s). Apenas os primeiros serão enviados.`);
    }

    setEnviando(true);
    setProgressoPercentual(0);
    setRotuloProgresso("");

    const urlsEnviadas: string[] = [];
    let falhas = 0;

    try {
      for (let indice = 0; indice < arquivosSelecionados.length; indice++) {
        const arquivo = arquivosSelecionados[indice]!;
        const prefixo =
          arquivosSelecionados.length > 1
            ? `Enviando ${indice + 1}/${arquivosSelecionados.length}`
            : "Enviando";

        setProgressoPercentual(0);
        setRotuloProgresso(`${prefixo} (0%)`);

        try {
          const resultado = await servicoUpload.enviarMidia({
            organizacaoId,
            arquivo,
            categoria,
            aoAtualizarProgresso: (percentual) => {
              setProgressoPercentual(percentual);
              setRotuloProgresso(`${prefixo} (${percentual}%)`);
            },
          });
          urlsEnviadas.push(resultado.urlPublica);
        } catch (erro) {
          falhas += 1;
          if (arquivosSelecionados.length === 1) {
            const mensagem =
              erro instanceof Error
                ? erro.message
                : "Não foi possível enviar o arquivo. Verifique o formato e o tamanho.";
            notificar.erro(mensagem);
          }
        }
      }

      if (urlsEnviadas.length > 0) {
        if (permitirMultiplos && aoAlterarUrls) {
          aoAlterarUrls(urlsEnviadas);
        } else {
          aoAlterarUrl(urlsEnviadas[0]!);
        }

        if (falhas === 0) {
          notificar.sucesso(
            urlsEnviadas.length > 1
              ? `${urlsEnviadas.length} arquivos enviados com sucesso.`
              : "Arquivo enviado com sucesso.",
          );
        } else {
          notificar.erro(
            `${urlsEnviadas.length} enviado(s), mas ${falhas} arquivo(s) falharam.`,
          );
        }
      } else if (arquivosSelecionados.length > 1 && falhas > 0) {
        notificar.erro("Não foi possível enviar os arquivos selecionados.");
      }
    } finally {
      setEnviando(false);
      setRotuloProgresso("");
    }
  }

  return (
    <div className="space-y-2 rounded-lg border border-marfim-300 bg-white p-3.5">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <label htmlFor={idCampoTexto} className="text-sm font-medium text-mineral-950">
          {rotulo}
          {obrigatorio ? (
            <span className="ml-1 text-destaque-terraco" aria-hidden="true">
              *
            </span>
          ) : null}
        </label>

        <div className="flex items-center gap-2">
          <input
            ref={referenciaEntradaArquivo}
            id={idEntradaArquivo}
            type="file"
            accept={tiposAceitos}
            multiple={permitirMultiplos}
            disabled={desabilitado || enviando}
            onChange={aoEscolherArquivo}
            className="sr-only"
          />
          <Botao
            variante="operacional_secundario"
            tamanho="compacto"
            carregando={enviando}
            textoCarregando={rotuloProgresso || `Enviando (${progressoPercentual}%)`}
            disabled={desabilitado}
            onClick={() => referenciaEntradaArquivo.current?.click()}
          >
            <Upload className="h-3.5 w-3.5" aria-hidden="true" />
            <span>
              {categoria === "video"
                ? "Enviar vídeo"
                : permitirMultiplos
                  ? "Enviar imagens"
                  : "Enviar imagem"}
            </span>
          </Botao>

          {!obrigatorio && valorUrl ? (
            <Botao
              variante="fantasma"
              tamanho="compacto"
              disabled={desabilitado || enviando}
              aria-label={`Remover ${rotulo.toLowerCase()}`}
              onClick={() => {
                aoAlterarUrl("");
              }}
            >
              <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
            </Botao>
          ) : null}
        </div>
      </div>

      {textoAuxiliar ? <p className="text-xs text-mineral-600">{textoAuxiliar}</p> : null}

      <input
        id={idCampoTexto}
        type="text"
        value={valorUrl}
        disabled={desabilitado || enviando}
        placeholder={
          categoria === "video"
            ? "Envie um MP4/WebM até 25 MB ou cole o endereço do vídeo"
            : "Envie WebP/JPEG/PNG/AVIF até 8 MB ou informe o endereço da imagem"
        }
        onChange={(evento) => {
          aoAlterarUrl(evento.target.value);
        }}
        className="min-h-10 w-full rounded-md border border-marfim-300 bg-marfim-50/50 px-3 py-2 text-xs text-mineral-900 placeholder:text-mineral-500 focus:border-mineral-950 focus:bg-white focus:outline-none disabled:opacity-60"
      />

      {enviando ? (
        <div
          role="progressbar"
          aria-valuenow={progressoPercentual}
          aria-valuemin={0}
          aria-valuemax={100}
          aria-label="Progresso do envio de mídia"
          className="h-1.5 w-full overflow-hidden rounded-full bg-marfim-200"
        >
          <div
            style={{ width: `${progressoPercentual}%` }}
            className="h-full bg-mineral-950 transition-all duration-150"
          />
        </div>
      ) : null}
    </div>
  );
}
