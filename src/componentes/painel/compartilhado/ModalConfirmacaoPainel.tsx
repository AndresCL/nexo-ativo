"use client";

interface PropriedadesModalConfirmacaoPainel {
  readonly aberto: boolean;
  readonly titulo: string;
  readonly mensagem: string;
  readonly rotuloConfirmar?: string;
  readonly rotuloCancelar?: string;
  readonly carregando?: boolean;
  readonly aoConfirmar: () => void;
  readonly aoCancelar: () => void;
}

export function ModalConfirmacaoPainel({
  aberto,
  titulo,
  mensagem,
  rotuloConfirmar = "Confirmar",
  rotuloCancelar = "Cancelar",
  carregando = false,
  aoConfirmar,
  aoCancelar,
}: PropriedadesModalConfirmacaoPainel) {
  if (!aberto) return null;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="titulo-modal-confirmacao-painel"
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4"
    >
      <div className="w-full max-w-sm space-y-4 rounded-2xl border border-mineral-200 bg-white p-5 shadow-xl">
        <h3
          id="titulo-modal-confirmacao-painel"
          className="text-sm font-bold text-mineral-950"
        >
          {titulo}
        </h3>
        <p className="text-xs text-mineral-600">{mensagem}</p>
        <div className="flex justify-end gap-2">
          <button
            type="button"
            disabled={carregando}
            onClick={aoCancelar}
            className="rounded-xl border border-mineral-200 bg-white px-3 py-1.5 text-xs font-semibold text-mineral-700 hover:bg-mineral-50"
          >
            {rotuloCancelar}
          </button>
          <button
            type="button"
            disabled={carregando}
            onClick={aoConfirmar}
            className="rounded-xl bg-red-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-red-700 disabled:opacity-60"
          >
            {carregando ? "Processando..." : rotuloConfirmar}
          </button>
        </div>
      </div>
    </div>
  );
}

