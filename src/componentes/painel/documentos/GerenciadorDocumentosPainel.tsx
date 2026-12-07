"use client";

import { useEffect, useState } from "react";
import { Check, Copy, ExternalLink, FileText, Pencil, Plus, Trash2 } from "lucide-react";
import {
  LIMITE_MAXIMO_DOCUMENTOS_ORGANIZACAO,
  type DocumentoOrganizacao,
} from "@/dominio/entidades/documentoDigital";
import {
  excluirDocumentoOrganizacaoCliente,
  listarDocumentosOrganizacaoCliente,
  salvarDocumentoOrganizacaoCliente,
} from "@/infraestrutura/documentos/servicoDocumentoCliente";
import { FormularioDocumentoPainel } from "./FormularioDocumentoPainel";
import { ModalConfirmacaoPainel } from "../compartilhado/ModalConfirmacaoPainel";

interface PropriedadesGerenciadorDocumentosPainel {
  readonly organizacaoId: string;
  readonly identificadorPublico: string;
  readonly documentosIniciais?: readonly DocumentoOrganizacao[];
  readonly documentoIdVinculado?: string;
  readonly aoVincularDocumento?: (documentoId: string) => void;
}

export function GerenciadorDocumentosPainel({
  organizacaoId,
  identificadorPublico,
  documentosIniciais,
  documentoIdVinculado,
  aoVincularDocumento,
}: PropriedadesGerenciadorDocumentosPainel) {
  const [documentos, setDocumentos] = useState<readonly DocumentoOrganizacao[]>(
    documentosIniciais ?? [],
  );
  const [carregando, setCarregando] = useState(!documentosIniciais);
  const [emEdicao, setEmEdicao] = useState<DocumentoOrganizacao | null>(null);
  const [salvando, setSalvando] = useState(false);
  const [copiado, setCopiado] = useState(false);
  const [documentoParaExcluir, setDocumentoParaExcluir] = useState<DocumentoOrganizacao | null>(null);
  const [excluindo, setExcluindo] = useState(false);

  useEffect(() => {
    if (documentosIniciais) return;
    let ativo = true;
    listarDocumentosOrganizacaoCliente(organizacaoId)
      .then((lista) => {
        if (ativo) setDocumentos(lista);
      })
      .finally(() => {
        if (ativo) setCarregando(false);
      });
    return () => {
      ativo = false;
    };
  }, [organizacaoId, documentosIniciais]);

  const documentosVisiveis = documentoIdVinculado
    ? documentos.filter((d) => d.id === documentoIdVinculado)
    : documentos;
  const documentosOutros = documentoIdVinculado
    ? documentos.filter((d) => d.id !== documentoIdVinculado)
    : [];

  const caminhoPublico = `/${identificadorPublico}/documentos`;

  function abrirNovoDocumento() {
    const id = documentoIdVinculado ?? `documento-${Date.now()}`;
    setEmEdicao({
      id,
      organizacaoId,
      slug: "documento",
      titulo: "",
      paginas: [],
      ordemExibicao: documentos.length,
      ativo: true,
      atualizadoEmIso: new Date().toISOString(),
    });
  }

  async function salvar(documento: DocumentoOrganizacao) {
    setSalvando(true);
    try {
      const salvo = await salvarDocumentoOrganizacaoCliente(documento);
      setDocumentos((atuais) => {
        const existe = atuais.some((c) => c.id === salvo.id);
        const lista = existe
          ? atuais.map((c) => (c.id === salvo.id ? salvo : c))
          : [...atuais, salvo];
        return lista.slice().sort((a, b) => a.ordemExibicao - b.ordemExibicao);
      });
      if (aoVincularDocumento && salvo.id !== documentoIdVinculado) {
        aoVincularDocumento(salvo.id);
      }
      setEmEdicao(null);
    } finally {
      setSalvando(false);
    }
  }

  function excluir(documento: DocumentoOrganizacao) {
    setDocumentoParaExcluir(documento);
  }

  async function confirmarExclusao() {
    if (!documentoParaExcluir) return;
    setExcluindo(true);
    try {
      await excluirDocumentoOrganizacaoCliente(documentoParaExcluir);
      setDocumentos((atuais) => atuais.filter((c) => c.id !== documentoParaExcluir.id));
      setDocumentoParaExcluir(null);
    } finally {
      setExcluindo(false);
    }
  }

  function copiarLink() {
    if (typeof window === "undefined") return;
    void navigator.clipboard.writeText(`${window.location.origin}${caminhoPublico}`);
    setCopiado(true);
    setTimeout(() => setCopiado(false), 2000);
  }

  return (
    <section className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <h2 className="text-base font-bold text-texto-primario">
            PDFs / Documentos em tela cheia
          </h2>
          <p className="text-xs text-texto-secundario">
            Suba um ou mais PDFs ou imagens em alta resolução para exibição em tela cheia.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={copiarLink}
            className="inline-flex items-center gap-1.5 rounded-xl border border-borda-sutil bg-superficie-elevada px-3 py-1.5 text-xs font-semibold text-texto-primario"
          >
            {copiado ? <Check className="h-3.5 w-3.5 text-emerald-500" /> : <Copy className="h-3.5 w-3.5" />}
            <span>{copiado ? "Link copiado" : "Copiar link"}</span>
          </button>

          <a
            href={caminhoPublico}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1.5 rounded-xl border border-borda-sutil bg-superficie-elevada px-3 py-1.5 text-xs font-semibold text-texto-primario"
          >
            <ExternalLink className="h-3.5 w-3.5" />
            <span>Visualizar</span>
          </a>

          {(documentoIdVinculado
            ? documentosVisiveis.length === 0
            : documentos.length < LIMITE_MAXIMO_DOCUMENTOS_ORGANIZACAO) ? (
            <button
              type="button"
              onClick={abrirNovoDocumento}
              className="inline-flex items-center gap-1.5 rounded-xl bg-mineral-950 px-3.5 py-1.5 text-xs font-semibold text-white hover:bg-mineral-800"
            >
              <Plus className="h-3.5 w-3.5" />
              <span>Novo documento</span>
            </button>
          ) : null}
        </div>
      </div>

      {emEdicao ? (
        <FormularioDocumentoPainel
          organizacaoId={organizacaoId}
          documentoInicial={emEdicao}
          todosDocumentos={documentos}
          salvando={salvando}
          aoSalvar={salvar}
          aoCancelar={() => setEmEdicao(null)}
        />
      ) : null}

      {carregando ? (
        <p className="text-xs text-texto-secundario">Carregando documentos...</p>
      ) : documentosVisiveis.length === 0 && !emEdicao ? (
        <div className="rounded-2xl border border-dashed border-borda-sutil p-6 text-center">
          <FileText className="mx-auto h-7 w-7 text-texto-secundario" />
          <p className="mt-2 text-sm font-semibold text-texto-primario">
            Nenhum documento cadastrado ainda
          </p>
          <p className="mt-1 text-xs text-texto-secundario">
            Crie seu primeiro documento enviando um PDF ou fotos das páginas.
          </p>
          <button
            type="button"
            onClick={abrirNovoDocumento}
            className="mt-4 inline-flex items-center gap-1.5 rounded-xl bg-mineral-950 px-4 py-2 text-xs font-semibold text-white hover:bg-mineral-800"
          >
            <Plus className="h-3.5 w-3.5" />
            <span>Carregar PDF ou imagens</span>
          </button>
        </div>
      ) : (
        <ul className="space-y-2">
          {documentosVisiveis.map((documento) => (
            <li
              key={documento.id}
              className="flex items-center justify-between gap-3 rounded-2xl border border-borda-sutil bg-superficie-base px-4 py-3"
            >
              <div className="min-w-0">
                <div className="flex items-center gap-2">
                  <p className="truncate text-sm font-semibold text-texto-primario">
                    {documento.titulo}
                  </p>
                  {!documento.ativo ? (
                    <span className="rounded-full bg-superficie-elevada px-2 py-0.5 text-[10px] font-semibold text-texto-secundario">
                      Oculto
                    </span>
                  ) : null}
                </div>
                <p className="text-xs text-texto-secundario">
                  {documento.paginas.length}{" "}
                  {documento.paginas.length === 1 ? "página" : "páginas"}
                  {documento.subtituloOpcional ? ` · ${documento.subtituloOpcional}` : ""}
                </p>
              </div>

              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => setEmEdicao(documento)}
                  aria-label={`Editar ${documento.titulo}`}
                  className="rounded-xl border border-borda-sutil p-2 text-texto-primario hover:bg-superficie-elevada"
                >
                  <Pencil className="h-3.5 w-3.5" />
                </button>
                <button
                  type="button"
                  onClick={() => void excluir(documento)}
                  aria-label={`Excluir ${documento.titulo}`}
                  className="rounded-xl border border-borda-sutil p-2 text-red-500 hover:bg-red-500/10"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                </button>
              </div>
            </li>
          ))}
        </ul>
      )}

      {documentosOutros.length > 0 ? (
        <div className="space-y-2 border-t border-borda-sutil pt-3">
          <p className="text-[11px] font-semibold uppercase tracking-wider text-texto-secundario">
            Outros documentos da organização ({documentosOutros.length})
          </p>
          <ul className="space-y-1.5">
            {documentosOutros.map((documento) => (
              <li
                key={documento.id}
                className="flex items-center justify-between gap-2 rounded-xl border border-borda-sutil bg-superficie-elevada/50 px-3 py-2"
              >
                <div className="min-w-0">
                  <p className="truncate text-xs font-medium text-texto-primario">
                    {documento.titulo}
                  </p>
                  <p className="text-[11px] text-texto-secundario">
                    {documento.paginas.length}{" "}
                    {documento.paginas.length === 1 ? "página" : "páginas"}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => void excluir(documento)}
                  aria-label={`Excluir ${documento.titulo}`}
                  className="rounded-lg border border-borda-sutil p-1.5 text-red-500 hover:bg-red-500/10"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                </button>
              </li>
            ))}
          </ul>
        </div>
      ) : null}

      <ModalConfirmacaoPainel
        aberto={Boolean(documentoParaExcluir)}
        titulo="Excluir documento"
        mensagem={
          documentoParaExcluir
            ? `Excluir "${documentoParaExcluir.titulo}"? Esta ação não pode ser desfeita.`
            : ""
        }
        rotuloConfirmar="Excluir"
        carregando={excluindo}
        aoConfirmar={() => void confirmarExclusao()}
        aoCancelar={() => setDocumentoParaExcluir(null)}
      />
    </section>
  );
}

