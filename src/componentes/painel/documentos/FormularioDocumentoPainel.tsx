"use client";

import { useState, type FormEvent } from "react";
import {
  garantirSlugDocumentoUnico,
  gerarSlugDocumento,
  ordenarPaginasDocumento,
  type DocumentoOrganizacao,
  type PaginaDocumento,
} from "@/dominio/entidades/documentoDigital";
import { removerArquivosDocumentoStorage } from "@/infraestrutura/documentos/servicoDocumentoCliente";
import { GradeMiniaturasPaginas } from "./GradeMiniaturasPaginas";
import {
  UploadPaginasDocumento,
  type ResultadoUploadDocumento,
} from "./UploadPaginasDocumento";

interface PropriedadesFormularioDocumentoPainel {
  readonly organizacaoId: string;
  readonly documentoInicial: DocumentoOrganizacao;
  readonly todosDocumentos: readonly DocumentoOrganizacao[];
  readonly salvando: boolean;
  readonly aoSalvar: (documento: DocumentoOrganizacao) => Promise<void>;
  readonly aoCancelar: () => void;
}

export function FormularioDocumentoPainel({
  organizacaoId,
  documentoInicial,
  todosDocumentos,
  aoSalvar,
}: PropriedadesFormularioDocumentoPainel) {
  const [titulo, setTitulo] = useState(documentoInicial.titulo);
  const [subtitulo, setSubtitulo] = useState(documentoInicial.subtituloOpcional ?? "");
  const [ativo, setAtivo] = useState(documentoInicial.ativo);
  const [paginas, setPaginas] = useState<readonly PaginaDocumento[]>(documentoInicial.paginas);
  const [urlPdfOriginal, setUrlPdfOriginal] = useState<string | undefined>(
    documentoInicial.urlPdfOriginal,
  );
  const [caminhoPdfStorage, setCaminhoPdfStorage] = useState<string | undefined>(
    documentoInicial.caminhoPdfStorageOpcional,
  );
  const [erro, setErro] = useState<string | null>(null);

  async function salvarAutomaticamente(
    novasPaginas: readonly PaginaDocumento[],
    novaUrlPdfOriginal?: string,
    novoCaminhoPdfStorage?: string,
  ) {
    const tituloFinal = titulo.trim() || "Documento";
    const baseSlug = gerarSlugDocumento(tituloFinal);
    const slug = garantirSlugDocumentoUnico(baseSlug, todosDocumentos, documentoInicial.id);

    await aoSalvar({
      ...documentoInicial,
      titulo: tituloFinal,
      slug,
      subtituloOpcional: subtitulo.trim() || undefined,
      ativo,
      paginas: novasPaginas,
      urlPdfOriginal: novaUrlPdfOriginal,
      caminhoPdfStorageOpcional: novoCaminhoPdfStorage,
      atualizadoEmIso: new Date().toISOString(),
    });
  }

  function tratarUpload(resultado: ResultadoUploadDocumento) {
    setErro(null);
    if (resultado.substituirExistentes) {
      const antigos = [
        caminhoPdfStorage,
        ...paginas.map((p) => p.caminhoStorageOpcional),
      ];
      void removerArquivosDocumentoStorage(antigos);
      const novasPaginas = ordenarPaginasDocumento(resultado.paginas);
      setPaginas(novasPaginas);
      setUrlPdfOriginal(resultado.urlPdfOriginal);
      setCaminhoPdfStorage(resultado.caminhoPdfStorageOpcional);
      void salvarAutomaticamente(
        novasPaginas,
        resultado.urlPdfOriginal,
        resultado.caminhoPdfStorageOpcional,
      );
      return;
    }

    const novasPaginas = ordenarPaginasDocumento([...paginas, ...resultado.paginas]);
    const proximaUrlPdf = resultado.urlPdfOriginal ?? urlPdfOriginal;
    const proximoCaminhoPdf = resultado.caminhoPdfStorageOpcional ?? caminhoPdfStorage;
    setPaginas(novasPaginas);
    setUrlPdfOriginal(proximaUrlPdf);
    setCaminhoPdfStorage(proximoCaminhoPdf);
    void salvarAutomaticamente(novasPaginas, proximaUrlPdf, proximoCaminhoPdf);
  }

  function moverPagina(indice: number, direcao: -1 | 1) {
    const destino = indice + direcao;
    if (destino < 0 || destino >= paginas.length) return;
    const copia = paginas.slice();
    const [removida] = copia.splice(indice, 1);
    if (!removida) return;
    copia.splice(destino, 0, removida);
    setPaginas(ordenarPaginasDocumento(copia));
  }

  function removerPagina(indice: number) {
    const alvo = paginas[indice];
    if (alvo?.caminhoStorageOpcional) {
      void removerArquivosDocumentoStorage([alvo.caminhoStorageOpcional]);
    }
    setPaginas(ordenarPaginasDocumento(paginas.filter((_, i) => i !== indice)));
  }

  async function submeter(evento: FormEvent) {
    evento.preventDefault();
    setErro(null);

    if (titulo.trim().length < 2) {
      setErro("Informe o título do documento (ex.: Catálogo, Grade de horários).");
      return;
    }

    if (paginas.length === 0) {
      setErro("Envie um PDF ou pelo menos uma imagem do documento.");
      return;
    }

    const slug = garantirSlugDocumentoUnico(
      gerarSlugDocumento(titulo),
      todosDocumentos,
      documentoInicial.id,
    );

    try {
      await aoSalvar({
        ...documentoInicial,
        slug,
        titulo: titulo.trim(),
        subtituloOpcional: subtitulo.trim() || undefined,
        urlPdfOriginal,
        caminhoPdfStorageOpcional: caminhoPdfStorage,
        paginas: ordenarPaginasDocumento(paginas),
        ativo,
      });
    } catch (falha) {
      setErro(falha instanceof Error ? falha.message : "Erro ao salvar o documento.");
    }
  }

  return (
    <form onSubmit={submeter} className="space-y-4 rounded-2xl border border-borda-sutil bg-superficie-base p-4">
      <div className="grid gap-3 sm:grid-cols-2">
        <label className="block space-y-1">
          <span className="text-xs font-semibold text-texto-primario">Título do PDF / documento</span>
          <input
            type="text"
            value={titulo}
            onChange={(e) => setTitulo(e.target.value)}
            placeholder="Ex.: Grade de horários, Catálogo, Tabela de planos"
            maxLength={80}
            className="w-full rounded-xl border border-borda-sutil bg-superficie-elevada px-3 py-2 text-sm text-texto-primario"
          />
        </label>

        <label className="block space-y-1">
          <span className="text-xs font-semibold text-texto-primario">
            Horário ou observação (opcional)
          </span>
          <input
            type="text"
            value={subtitulo}
            onChange={(e) => setSubtitulo(e.target.value)}
            placeholder="Ex.: Atualizado em 2026 · Seg a sex, 7h30 às 21h30"
            maxLength={140}
            className="w-full rounded-xl border border-borda-sutil bg-superficie-elevada px-3 py-2 text-sm text-texto-primario"
          />
        </label>
      </div>

      <UploadPaginasDocumento
        organizacaoId={organizacaoId}
        documentoId={documentoInicial.id}
        quantidadeAtual={paginas.length}
        aoConcluirUpload={tratarUpload}
        aoErro={setErro}
      />

      <GradeMiniaturasPaginas
        paginas={paginas}
        aoMover={moverPagina}
        aoRemover={removerPagina}
      />

      <label className="inline-flex cursor-pointer items-center gap-2 text-xs text-texto-primario">
        <input
          type="checkbox"
          checked={ativo}
          onChange={(e) => setAtivo(e.target.checked)}
          className="h-4 w-4 rounded"
        />
        <span>Documento visível na vitrine pública</span>
      </label>

      {erro ? <p className="text-xs font-medium text-red-500">{erro}</p> : null}
    </form>
  );
}

