"use client";

import { useState, type ChangeEvent } from "react";
import { FileText, ImagePlus, Loader2 } from "lucide-react";
import {
  LIMITE_MAXIMO_PAGINAS_DOCUMENTO,
  type PaginaDocumento,
} from "@/dominio/entidades/documentoDigital";
import {
  enviarPaginaDocumentoStorage,
  enviarPdfOriginalDocumentoStorage,
} from "@/infraestrutura/documentos/servicoDocumentoCliente";
import { converterPdfParaImagensWebp } from "@/utilitarios/converterPdfParaImagens";
import { otimizarImagemParaUpload } from "@/utilitarios/otimizarImagemUpload";

export interface ResultadoUploadDocumento {
  readonly paginas: readonly PaginaDocumento[];
  readonly urlPdfOriginal?: string;
  readonly caminhoPdfStorageOpcional?: string;
  readonly substituirExistentes: boolean;
}

interface PropriedadesUploadPaginasDocumento {
  readonly organizacaoId: string;
  readonly documentoId: string;
  readonly quantidadeAtual: number;
  readonly aoConcluirUpload: (resultado: ResultadoUploadDocumento) => void;
  readonly aoErro: (mensagem: string) => void;
}

function lerDimensoesImagem(arquivo: File): Promise<{ largura: number; altura: number }> {
  return new Promise((resolver) => {
    const url = URL.createObjectURL(arquivo);
    const img = new Image();
    img.onload = () => {
      URL.revokeObjectURL(url);
      resolver({
        largura: Math.max(1, img.naturalWidth || 1200),
        altura: Math.max(1, img.naturalHeight || 1600),
      });
    };
    img.onerror = () => {
      URL.revokeObjectURL(url);
      resolver({ largura: 1200, altura: 1600 });
    };
    img.src = url;
  });
}

function ehArquivoPdf(arquivo: File): boolean {
  return (
    arquivo.type === "application/pdf" ||
    arquivo.name.toLowerCase().endsWith(".pdf")
  );
}

export function UploadPaginasDocumento({
  organizacaoId,
  documentoId,
  quantidadeAtual,
  aoConcluirUpload,
  aoErro,
}: PropriedadesUploadPaginasDocumento) {
  const [progressoTexto, setProgressoTexto] = useState<string | null>(null);

  async function tratarSelecaoArquivos(evento: ChangeEvent<HTMLInputElement>) {
    const lista = evento.target.files;
    if (!lista || lista.length === 0) {
      evento.target.value = "";
      return;
    }

    const arquivos = Array.from(lista);
    evento.target.value = "";

    const vagasRestantes = LIMITE_MAXIMO_PAGINAS_DOCUMENTO - quantidadeAtual;
    if (vagasRestantes <= 0) {
      aoErro(`Limite de ${LIMITE_MAXIMO_PAGINAS_DOCUMENTO} páginas atingido.`);
      return;
    }

    try {
      const novasPaginas: PaginaDocumento[] = [];
      let ultimaUrlPdf: string | undefined;
      let ultimoCaminhoPdf: string | undefined;
      let indiceOrdem = quantidadeAtual;

      for (const arquivo of arquivos) {
        if (novasPaginas.length >= vagasRestantes) {
          break;
        }

        if (ehArquivoPdf(arquivo)) {
          setProgressoTexto(`Lendo PDF ${arquivo.name}...`);
          const convertidas = await converterPdfParaImagensWebp(arquivo, {
            aoProgredir: (atual, total) =>
              setProgressoTexto(`Convertendo página ${atual} de ${total}...`),
          });

          setProgressoTexto("Enviando PDF original...");
          const pdfEnviado = await enviarPdfOriginalDocumentoStorage(
            organizacaoId,
            documentoId,
            arquivo,
          );
          ultimaUrlPdf = pdfEnviado.url;
          ultimoCaminhoPdf = pdfEnviado.caminhoStorage;

          const restanteParaPdf = vagasRestantes - novasPaginas.length;
          const paginasParaEnviar = convertidas.slice(0, restanteParaPdf);

          for (let i = 0; i < paginasParaEnviar.length; i++) {
            const item = paginasParaEnviar[i]!;
            setProgressoTexto(
              `Enviando página ${i + 1} de ${paginasParaEnviar.length}...`,
            );
            const upload = await enviarPaginaDocumentoStorage(
              organizacaoId,
              documentoId,
              item.arquivo,
              indiceOrdem,
            );
            novasPaginas.push({
              url: upload.url,
              largura: item.largura,
              altura: item.altura,
              ordem: indiceOrdem,
              caminhoStorageOpcional: upload.caminhoStorage,
            });
            indiceOrdem += 1;
          }
        } else {
          setProgressoTexto(
            `Otimizando e enviando imagem ${novasPaginas.length + 1}...`,
          );
          const otimizado = await otimizarImagemParaUpload(arquivo, {
            larguraMaximaPx: 1600,
            alturaMaximaPx: 2400,
            qualidade: 0.84,
          });
          const { largura, altura } = await lerDimensoesImagem(otimizado);
          const upload = await enviarPaginaDocumentoStorage(
            organizacaoId,
            documentoId,
            otimizado,
            indiceOrdem,
          );
          novasPaginas.push({
            url: upload.url,
            largura,
            altura,
            ordem: indiceOrdem,
            caminhoStorageOpcional: upload.caminhoStorage,
          });
          indiceOrdem += 1;
        }
      }

      if (novasPaginas.length > 0) {
        aoConcluirUpload({
          paginas: novasPaginas,
          urlPdfOriginal: ultimaUrlPdf,
          caminhoPdfStorageOpcional: ultimoCaminhoPdf,
          substituirExistentes: false,
        });
      }
    } catch (erro) {
      aoErro(erro instanceof Error ? erro.message : "Falha ao enviar os arquivos.");
    } finally {
      setProgressoTexto(null);
    }
  }

  return (
    <div className="space-y-2">
      <div className="flex flex-wrap gap-2">
        <label className="inline-flex cursor-pointer items-center gap-2 rounded-xl border border-borda-sutil bg-superficie-elevada px-3.5 py-2 text-xs font-semibold text-texto-primario transition hover:border-marca-primaria/50">
          {progressoTexto ? (
            <Loader2 className="h-4 w-4 animate-spin text-marca-primaria" />
          ) : (
            <FileText className="h-4 w-4 text-marca-primaria" />
          )}
          <span>Enviar PDF</span>
          <input
            type="file"
            accept="application/pdf,.pdf"
            multiple
            disabled={Boolean(progressoTexto)}
            onChange={tratarSelecaoArquivos}
            className="sr-only"
          />
        </label>

        <label className="inline-flex cursor-pointer items-center gap-2 rounded-xl border border-borda-sutil bg-superficie-elevada px-3.5 py-2 text-xs font-semibold text-texto-primario transition hover:border-marca-primaria/50">
          <ImagePlus className="h-4 w-4 text-marca-primaria" />
          <span>Adicionar imagens ({quantidadeAtual}/{LIMITE_MAXIMO_PAGINAS_DOCUMENTO})</span>
          <input
            type="file"
            accept="image/png,image/jpeg,image/webp"
            multiple
            disabled={Boolean(progressoTexto)}
            onChange={tratarSelecaoArquivos}
            className="sr-only"
          />
        </label>
      </div>

      {progressoTexto ? (
        <p className="text-xs font-medium text-marca-primaria">{progressoTexto}</p>
      ) : (
        <p className="text-xs text-texto-secundario">
          Você pode enviar um ou mais PDFs (as páginas são convertidas automaticamente) ou imagens PNG/JPG/WebP.
        </p>
      )}
    </div>
  );
}

