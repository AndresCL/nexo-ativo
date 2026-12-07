"use client";

import { Check, Copy } from "lucide-react";
import { useEffect, useState } from "react";
import { rastreadorEventosBlogGa4 } from "@/infraestrutura/analytics/rastreadorEventosBlogGa4";

interface PropriedadesBotaoCopiarExemploMensagem {
  readonly slugArtigo: string;
  readonly idExemplo: string;
  readonly categoriaExemplo: string;
  readonly tituloExemplo: string;
  readonly mensagem: string;
}

export function BotaoCopiarExemploMensagem({
  slugArtigo,
  idExemplo,
  categoriaExemplo,
  tituloExemplo,
  mensagem,
}: PropriedadesBotaoCopiarExemploMensagem) {
  const [estadoCopia, setEstadoCopia] = useState<"ocioso" | "copiado" | "erro">("ocioso");

  useEffect(() => {
    if (estadoCopia === "ocioso") {
      return;
    }
    const temporizador = window.setTimeout(() => {
      setEstadoCopia("ocioso");
    }, 2200);
    return () => window.clearTimeout(temporizador);
  }, [estadoCopia]);

  async function copiarMensagem() {
    if (typeof navigator === "undefined" || !navigator.clipboard?.writeText) {
      setEstadoCopia("erro");
      return;
    }

    try {
      await navigator.clipboard.writeText(mensagem);
      setEstadoCopia("copiado");
      rastreadorEventosBlogGa4.registrarCopiaExemplo({
        article_slug: slugArtigo,
        example_id: idExemplo,
        example_category: categoriaExemplo,
      });
    } catch {
      setEstadoCopia("erro");
    }
  }

  return (
    <button
      type="button"
      onClick={copiarMensagem}
      aria-label={`Copiar mensagem: ${tituloExemplo}`}
      className="inline-flex shrink-0 items-center gap-1.5 rounded-lg border border-neutral-200 bg-white px-2.5 py-1.5 text-xs font-medium text-mineral-800 transition-colors hover:border-neutral-300 hover:bg-marfim-100 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-mineral-900"
    >
      {estadoCopia === "copiado" ? (
        <>
          <Check className="h-3.5 w-3.5 text-mineral-900" aria-hidden="true" />
          <span>Copiado</span>
        </>
      ) : estadoCopia === "erro" ? (
        <span>Não foi possível copiar</span>
      ) : (
        <>
          <Copy className="h-3.5 w-3.5 text-neutral-500" aria-hidden="true" />
          <span>Copiar</span>
        </>
      )}
    </button>
  );
}

