"use client";

import { useState } from "react";
import { Trash2 } from "lucide-react";

export interface PropriedadesBotaoConfirmacaoExclusao {
  readonly aoConfirmar: () => Promise<void> | void;
  readonly desabilitado?: boolean;
  readonly rotuloAcessibilidade?: string;
}

/**
 * Botão de exclusão com confirmação inline em duas etapas.
 */
export function BotaoConfirmacaoExclusao({
  aoConfirmar,
  desabilitado = false,
  rotuloAcessibilidade = "Excluir item",
}: PropriedadesBotaoConfirmacaoExclusao) {
  const [confirmando, setConfirmando] = useState(false);
  const [excluindo, setExcluindo] = useState(false);

  const confirmarExclusao = async () => {
    if (excluindo || desabilitado) return;
    setExcluindo(true);
    try {
      await aoConfirmar();
      setConfirmando(false);
    } finally {
      setExcluindo(false);
    }
  };

  if (confirmando) {
    return (
      <div className="flex items-center gap-1.5">
        <button
          type="button"
          onClick={() => void confirmarExclusao()}
          disabled={excluindo || desabilitado}
          className="rounded-lg bg-red-600 px-2.5 py-1.5 text-xs font-medium text-white transition-colors hover:bg-red-700 disabled:opacity-50"
        >
          {excluindo ? "Excluindo..." : "Sim, excluir"}
        </button>
        <button
          type="button"
          onClick={() => setConfirmando(false)}
          disabled={excluindo}
          className="rounded-lg border border-border-sutil bg-superficie-base px-2.5 py-1.5 text-xs font-medium text-texto-secundario transition-colors hover:bg-superficie-suave disabled:opacity-50"
        >
          Cancelar
        </button>
      </div>
    );
  }

  return (
    <button
      type="button"
      onClick={() => setConfirmando(true)}
      disabled={desabilitado}
      aria-label={rotuloAcessibilidade}
      title="Excluir"
      className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-border-sutil bg-superficie-base text-texto-terciario transition-colors hover:border-red-200 hover:bg-red-50 hover:text-red-600 disabled:opacity-40"
    >
      <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
    </button>
  );
}

