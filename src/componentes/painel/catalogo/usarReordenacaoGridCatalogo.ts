"use client";

import { useState, type DragEvent } from "react";
import { reordenarItensPorDrag } from "@/dominio/editorial/filtroCatalogoAcervo";

export interface OpcoesReordenacaoGridCatalogo<
  T extends { readonly id: string; readonly ordemExibicao: number },
> {
  readonly itens: readonly T[];
  readonly habilitado: boolean;
  readonly aoAplicarOtimista: (novaLista: readonly T[]) => void;
  readonly aoPersistirAlterados: (itensAlterados: readonly T[]) => Promise<void>;
  readonly aoErro?: (erro: unknown) => void;
}

/**
 * Hook reutilizável para drag-and-drop em grid 2D (Produtos e Serviços) com:
 * - Proteção contra arrasto acidental em botões, links, inputs e galerias horizontais.
 * - Atualização otimista com rollback automático em caso de falha na persistência.
 */
export function useReordenacaoGridCatalogo<
  T extends { readonly id: string; readonly ordemExibicao: number },
>({
  itens,
  habilitado,
  aoAplicarOtimista,
  aoPersistirAlterados,
  aoErro,
}: OpcoesReordenacaoGridCatalogo<T>) {
  const [idArrastado, setIdArrastado] = useState<string | null>(null);
  const [idSobreposto, setIdSobreposto] = useState<string | null>(null);
  const [reordenando, setReordenando] = useState(false);

  const podeArrastar = habilitado && !reordenando;

  function aoIniciarArrasto(id: string, evento: DragEvent<HTMLElement>) {
    if (!podeArrastar) {
      evento.preventDefault();
      return;
    }
    const alvo = evento.target as HTMLElement | null;
    if (alvo?.closest("button, a, input, textarea, select, [data-gesto-horizontal='true']")) {
      evento.preventDefault();
      return;
    }
    evento.dataTransfer.effectAllowed = "move";
    evento.dataTransfer.setData("text/plain", id);
    setIdArrastado(id);
  }

  function aoArrastarSobre(id: string, evento: DragEvent<HTMLElement>) {
    if (!podeArrastar || !idArrastado || idArrastado === id) return;
    evento.preventDefault();
    evento.dataTransfer.dropEffect = "move";
    if (idSobreposto !== id) {
      setIdSobreposto(id);
    }
  }

  async function aoSoltar(idDestino: string, evento: DragEvent<HTMLElement>) {
    evento.preventDefault();
    const idOrigem = idArrastado || evento.dataTransfer.getData("text/plain");
    setIdArrastado(null);
    setIdSobreposto(null);

    if (!podeArrastar || !idOrigem || idOrigem === idDestino) return;

    const resultado = reordenarItensPorDrag(itens, idOrigem, idDestino);
    if (!resultado) return;

    const listaAnterior = itens;
    aoAplicarOtimista(resultado.listaAtualizada);
    setReordenando(true);

    try {
      await aoPersistirAlterados(resultado.itensAlterados);
    } catch (erro) {
      aoAplicarOtimista(listaAnterior);
      aoErro?.(erro);
    } finally {
      setReordenando(false);
    }
  }

  function aoFinalizarArrasto() {
    setIdArrastado(null);
    setIdSobreposto(null);
  }

  return {
    podeArrastar,
    reordenando,
    idArrastado,
    idSobreposto,
    aoIniciarArrasto,
    aoArrastarSobre,
    aoSoltar,
    aoFinalizarArrasto,
  };
}

