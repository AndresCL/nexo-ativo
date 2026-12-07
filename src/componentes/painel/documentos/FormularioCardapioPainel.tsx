"use client";

import { useState, type FormEvent } from "react";
import {
  garantirSlugCardapioUnico,
  gerarSlugCardapio,
  ordenarPaginasCardapio,
  type CardapioOrganizacao,
  type PaginaCardapio,
} from "@/dominio/entidades/cardapioDigital";
import { removerArquivosCardapioStorage } from "@/infraestrutura/documentos/servicoCardapioCliente";
import { GradeMiniaturasPaginas } from "./GradeMiniaturasPaginas";
import {
  UploadPaginasCardapio,
  type ResultadoUploadCardapio,
} from "./UploadPaginasCardapio";

interface PropriedadesFormularioCardapioPainel {
  readonly organizacaoId: string;
  readonly cardapioInicial: CardapioOrganizacao;
  readonly todosCardapios: readonly CardapioOrganizacao[];
  readonly salvando: boolean;
  readonly aoSalvar: (cardapio: CardapioOrganizacao) => Promise<void>;
  readonly aoCancelar: () => void;
}

export function FormularioCardapioPainel({
  organizacaoId,
  cardapioInicial,
  todosCardapios,
  salvando: _salvando,
  aoSalvar,
  aoCancelar: _aoCancelar,
}: PropriedadesFormularioCardapioPainel) {
  const [titulo, setTitulo] = useState(cardapioInicial.titulo);
  const [subtitulo, setSubtitulo] = useState(cardapioInicial.subtituloOpcional ?? "");
  const [ativo, setAtivo] = useState(cardapioInicial.ativo);
  const [paginas, setPaginas] = useState<readonly PaginaCardapio[]>(cardapioInicial.paginas);
  const [urlPdfOriginal, setUrlPdfOriginal] = useState<string | undefined>(
    cardapioInicial.urlPdfOriginal,
  );
  const [caminhoPdfStorage, setCaminhoPdfStorage] = useState<string | undefined>(
    cardapioInicial.caminhoPdfStorageOpcional,
  );
  const [erro, setErro] = useState<string | null>(null);

  async function salvarAutomaticamente(
    novasPaginas: readonly PaginaCardapio[],
    novaUrlPdfOriginal?: string,
    novoCaminhoPdfStorage?: string,
  ) {
    const tituloFinal = titulo.trim() || "Documento";
    const baseSlug = gerarSlugCardapio(tituloFinal);
    const slug = garantirSlugCardapioUnico(baseSlug, todosCardapios, cardapioInicial.id);

    await aoSalvar({
      ...cardapioInicial,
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

  function tratarUpload(resultado: ResultadoUploadCardapio) {
    setErro(null);
    if (resultado.substituirExistentes) {
      const antigos = [
        caminhoPdfStorage,
        ...paginas.map((p) => p.caminhoStorageOpcional),
      ];
      void removerArquivosCardapioStorage(antigos);
      const novasPaginas = ordenarPaginasCardapio(resultado.paginas);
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

    const novasPaginas = ordenarPaginasCardapio([...paginas, ...resultado.paginas]);
    setPaginas(novasPaginas);
    void salvarAutomaticamente(novasPaginas, urlPdfOriginal, caminhoPdfStorage);
  }

  function moverPagina(indice: number, direcao: -1 | 1) {
    const destino = indice + direcao;
    if (destino < 0 || destino >= paginas.length) return;
    const copia = paginas.slice();
    const [removida] = copia.splice(indice, 1);
    if (!removida) return;
    copia.splice(destino, 0, removida);
    setPaginas(ordenarPaginasCardapio(copia));
  }

  function removerPagina(indice: number) {
    const alvo = paginas[indice];
    if (alvo?.caminhoStorageOpcional) {
      void removerArquivosCardapioStorage([alvo.caminhoStorageOpcional]);
    }
    setPaginas(ordenarPaginasCardapio(paginas.filter((_, i) => i !== indice)));
  }

  async function submeter(evento: FormEvent) {
    evento.preventDefault();
    setErro(null);

    if (titulo.trim().length < 2) {
      setErro("Informe o título do cardápio (ex.: Almoço, Cafés, Bebidas).");
      return;
    }

    if (paginas.length === 0) {
      setErro("Envie um PDF ou pelo menos uma imagem do cardápio.");
      return;
    }

    const slug = garantirSlugCardapioUnico(
      gerarSlugCardapio(titulo),
      todosCardapios,
      cardapioInicial.id,
    );

    try {
      await aoSalvar({
        ...cardapioInicial,
        slug,
        titulo: titulo.trim(),
        subtituloOpcional: subtitulo.trim() || undefined,
        urlPdfOriginal,
        caminhoPdfStorageOpcional: caminhoPdfStorage,
        paginas: ordenarPaginasCardapio(paginas),
        ativo,
      });
    } catch (falha) {
      setErro(falha instanceof Error ? falha.message : "Erro ao salvar o cardápio.");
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

      <UploadPaginasCardapio
        organizacaoId={organizacaoId}
        cardapioId={cardapioInicial.id}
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

