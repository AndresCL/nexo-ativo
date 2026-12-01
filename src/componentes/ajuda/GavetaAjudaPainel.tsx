"use client";

import * as DialogoPrimitivo from "@radix-ui/react-dialog";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { ExternalLink, HelpCircle, X } from "lucide-react";
import { useState } from "react";
import { Botao } from "@/componentes/interface/Botao";
import { NOVIDADES_PAINEL, TagNovoPainel } from "@/componentes/painel/TagNovoPainel";
import { rastreadorEventosAjudaGa4 } from "@/infraestrutura/analytics/rastreadorEventosAjudaGa4";
import { ConteudoCentralAjuda } from "./ConteudoCentralAjuda";

export interface PropriedadesGavetaAjudaPainel {
  readonly contraido?: boolean;
  readonly varianteGatilho?: "sidebar" | "icone" | "titulo";
  readonly artigoInicialId?: string;
}

export function GavetaAjudaPainel({
  contraido = false,
  varianteGatilho = "sidebar",
  artigoInicialId,
}: PropriedadesGavetaAjudaPainel) {
  const [aberta, setAberta] = useState(false);
  const caminhoAtual = usePathname();

  function alterarEstado(proximoEstado: boolean) {
    setAberta(proximoEstado);
    if (proximoEstado) {
      rastreadorEventosAjudaGa4.registrarAberturaAjuda(caminhoAtual, "gaveta");
    }
  }

  return (
    <DialogoPrimitivo.Root open={aberta} onOpenChange={alterarEstado}>
      <DialogoPrimitivo.Trigger asChild>
        {varianteGatilho === "icone" ? (
          <Botao
            variante="fantasma"
            tamanho="compacto"
            aria-label="Abrir ajuda passo a passo"
            title="Ajuda passo a passo"
          >
            <HelpCircle className="h-5 w-5" aria-hidden="true" />
          </Botao>
        ) : varianteGatilho === "titulo" ? (
          <button
            type="button"
            aria-label="Como funciona esta página"
            title="Como funciona esta página"
            className="inline-flex h-6 w-6 shrink-0 items-center justify-center rounded-full text-mineral-400 transition-colors hover:bg-mineral-100 hover:text-mineral-900 focus-visible:outline-2 focus-visible:outline-mineral-950"
          >
            <HelpCircle className="h-4 w-4" aria-hidden="true" />
          </button>
        ) : (
          <button
            type="button"
            title={contraido ? "Ajuda passo a passo" : undefined}
            aria-label={contraido ? "Ajuda passo a passo" : undefined}
            className="flex min-h-10 w-full items-center justify-between gap-2 overflow-hidden rounded-lg px-3 py-2 text-sm text-mineral-600 transition-colors hover:bg-mineral-100/80 hover:text-mineral-950 focus-visible:outline-2 focus-visible:outline-mineral-950"
          >
            <div className="flex min-w-0 items-center gap-3">
              <span className="flex w-5 shrink-0 items-center justify-center">
                <HelpCircle className="h-4 w-4" aria-hidden="true" />
              </span>
              <span
                className={`whitespace-nowrap transition-opacity duration-150 ${contraido ? "opacity-0" : "opacity-100"
                  }`}
              >
                Ajuda passo a passo
              </span>
            </div>
            {!contraido && NOVIDADES_PAINEL.ajuda ? <TagNovoPainel /> : null}
          </button>
        )}
      </DialogoPrimitivo.Trigger>

      <DialogoPrimitivo.Portal>
        <DialogoPrimitivo.Overlay className="animacao-overlay-dialogo fixed inset-0 z-40 bg-mineral-950/45" />
        <DialogoPrimitivo.Content className="fixed inset-y-0 right-0 z-50 flex w-full max-w-lg flex-col bg-marfim-100/95 shadow-2xl backdrop-blur-xs">
          <header className="flex items-center justify-between gap-3 border-b border-marfim-200 bg-white px-5 py-4">
            <div className="min-w-0">
              <DialogoPrimitivo.Title className="text-base font-bold text-mineral-950">
                Central de Ajuda
              </DialogoPrimitivo.Title>
              <DialogoPrimitivo.Description className="text-xs text-mineral-500">
                Guias simples e passo a passo para usar cada recurso.
              </DialogoPrimitivo.Description>
            </div>

            <div className="flex items-center gap-1.5">
              <Link
                href="/ajuda"
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1 rounded-lg px-2.5 py-1.5 text-xs font-medium text-mineral-600 transition-colors hover:bg-mineral-100 hover:text-mineral-950"
                title="Abrir central de ajuda em página completa"
              >
                <span>Página completa</span>
                <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
              </Link>
              <DialogoPrimitivo.Close asChild>
                <Botao variante="fantasma" tamanho="compacto" aria-label="Fechar central de ajuda">
                  <X className="h-4 w-4" aria-hidden="true" />
                </Botao>
              </DialogoPrimitivo.Close>
            </div>
          </header>

          <div className="flex-1 overflow-y-auto overscroll-contain p-5">
            <ConteudoCentralAjuda
              origem="gaveta"
              rotaAtual={caminhoAtual}
              artigoInicialId={artigoInicialId}
              aoNavegarPainel={() => setAberta(false)}
            />
          </div>
        </DialogoPrimitivo.Content>
      </DialogoPrimitivo.Portal>
    </DialogoPrimitivo.Root>
  );
}

