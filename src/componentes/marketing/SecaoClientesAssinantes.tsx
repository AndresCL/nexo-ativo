"use client";

import { useEffect, useRef, useState } from "react";
import {
  CLIENTES_ASSINANTES,
  type ClienteAssinante,
} from "@/dominio/marketing/clientesAssinantes";

interface PropriedadesSecaoClientesAssinantes {
  readonly clientes?: readonly ClienteAssinante[];
}

/**
 * Faixa simples em preto e branco com as logos dos clientes assinantes.
 */
export function SecaoClientesAssinantes({
  clientes = CLIENTES_ASSINANTES,
}: PropriedadesSecaoClientesAssinantes) {
  const [clienteSelecionadoId, setClienteSelecionadoId] = useState<string | null>(null);
  const listaRef = useRef<HTMLUListElement>(null);

  useEffect(() => {
    if (!clienteSelecionadoId) return;

    function aoClicarFora(evento: PointerEvent) {
      const alvo = evento.target as HTMLElement | null;
      if (alvo?.closest("button") && listaRef.current?.contains(alvo)) {
        return;
      }
      setClienteSelecionadoId(null);
    }

    document.addEventListener("pointerdown", aoClicarFora);
    return () => document.removeEventListener("pointerdown", aoClicarFora);
  }, [clienteSelecionadoId]);

  if (clientes.length === 0) {
    return null;
  }

  const itensCarrossel = [...clientes, ...clientes];

  return (
    <section
      aria-label="Clientes que confiam no Nexo Ativo"
      className="bg-white py-10 sm:py-12"
    >
      <div className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8">
        <p className="text-center text-sm font-semibold tracking-tight text-neutral-600 sm:text-base">
          Alguns dos negócios e profissionais no Nexo Ativo
        </p>
        <div
          className="relative overflow-x-clip pt-16 pb-4 [mask-image:linear-gradient(to_right,transparent,black_8%,black_92%,transparent)]"
        >
          <ul
            ref={listaRef}
            className={`flex w-max flex-nowrap items-center gap-8 sm:gap-12 animate-[clientes-marquee_28s_linear_infinite] hover:[animation-play-state:paused] ${
              clienteSelecionadoId ? "[animation-play-state:paused]" : ""
            }`}
          >
            {itensCarrossel.map((cliente, indice) => {
              const ehCopia = indice >= clientes.length;
              const chaveItem = `${cliente.id}-${indice}`;
              const estaSelecionado = clienteSelecionadoId === chaveItem;
              return (
                <li
                  key={chaveItem}
                  aria-hidden={ehCopia}
                  className="group relative flex h-20 w-36 shrink-0 items-center justify-center px-2 sm:h-24 sm:w-44"
                >
                  <button
                    type="button"
                    onClick={() =>
                      setClienteSelecionadoId((atual) =>
                        atual === chaveItem ? null : chaveItem,
                      )
                    }
                    aria-pressed={estaSelecionado}
                    aria-label={cliente.nome}
                    className="relative flex h-full w-full cursor-pointer items-center justify-center focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-mineral-900 rounded-lg"
                  >
                    <span
                      role="tooltip"
                      className={`pointer-events-none absolute -top-1 left-1/2 z-10 flex -translate-x-1/2 flex-col items-center whitespace-nowrap rounded-xl bg-mineral-950 px-3 py-1.5 text-center text-white shadow-md transition-all duration-200 ${
                        estaSelecionado
                          ? "-translate-y-[112%] opacity-100"
                          : "-translate-y-full opacity-0 group-hover:-translate-y-[112%] group-hover:opacity-100"
                      }`}
                    >
                      <span className="text-xs font-semibold leading-tight">
                        {cliente.nome}
                      </span>
                      {cliente.segmento ? (
                        <span className="mt-0.5 text-[10px] font-normal text-mineral-300 leading-tight">
                          {cliente.segmento}
                        </span>
                      ) : null}
                    </span>
                    <img
                      src={cliente.logoSrc}
                      alt={ehCopia ? "" : cliente.nome}
                      loading="lazy"
                      className={`max-h-16 w-auto max-w-[140px] sm:max-h-20 sm:max-w-[180px] object-contain transition-all duration-300 ${
                        estaSelecionado
                          ? "grayscale-0 contrast-100 opacity-100"
                          : "grayscale contrast-125 opacity-75 group-hover:grayscale-0 group-hover:contrast-100 group-hover:opacity-100"
                      }`}
                    />
                  </button>
                </li>
              );
            })}
          </ul>
        </div>
      </div>

      <style>{`
        @keyframes clientes-marquee {
          from {
            transform: translateX(0);
          }
          to {
            transform: translateX(-50%);
          }
        }
      `}</style>
    </section>
  );
}

