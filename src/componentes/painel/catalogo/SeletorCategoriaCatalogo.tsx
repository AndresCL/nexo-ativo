"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { Check, ChevronDown, Plus } from "lucide-react";
import { normalizarTextoBusca } from "@/dominio/editorial/filtroCatalogoAcervo";
import { combinarClasses } from "@/utilitarios/combinarClasses";

export interface PropriedadesSeletorCategoriaCatalogo {
  readonly id?: string;
  readonly valor: string;
  readonly aoAlterar: (novaCategoria: string) => void;
  readonly opcoesExistentes: readonly string[];
  readonly placeholder?: string;
  readonly disabled?: boolean;
  readonly required?: boolean;
}

/**
 * Combobox reutilizável para padronizar categorias no painel:
 * - Sugere categorias já usadas na organização para seleção em 1 clique.
 * - Reaproveita automaticamente a grafia existente quando o texto bate sem acento/maiúscula.
 * - Exibe "+ Criar ..." somente quando a categoria é realmente nova.
 */
export function SeletorCategoriaCatalogo({
  id,
  valor,
  aoAlterar,
  opcoesExistentes,
  placeholder = "Selecione ou crie uma categoria",
  disabled = false,
  required = false,
}: PropriedadesSeletorCategoriaCatalogo) {
  const [aberto, setAberto] = useState(false);
  const [filtrando, setFiltrando] = useState(false);
  const containerRef = useRef<HTMLDivElement | null>(null);

  const opcoesUnicas = useMemo(() => {
    const mapa = new Map<string, string>();
    for (const opcao of opcoesExistentes) {
      const limpa = opcao.trim();
      if (!limpa) continue;
      const chave = normalizarTextoBusca(limpa);
      if (!mapa.has(chave)) {
        mapa.set(chave, limpa);
      }
    }
    return Array.from(mapa.values());
  }, [opcoesExistentes]);

  const termoNormalizado = normalizarTextoBusca(valor);

  const opcoesFiltradas = useMemo(() => {
    if (!filtrando || !termoNormalizado) return opcoesUnicas;
    return opcoesUnicas.filter((opcao) =>
      normalizarTextoBusca(opcao).includes(termoNormalizado),
    );
  }, [opcoesUnicas, filtrando, termoNormalizado]);

  const correspondenciaExata = useMemo(() => {
    if (!termoNormalizado) return null;
    return (
      opcoesUnicas.find((opcao) => normalizarTextoBusca(opcao) === termoNormalizado) ?? null
    );
  }, [opcoesUnicas, termoNormalizado]);

  useEffect(() => {
    if (!aberto) return;
    function aoClicarFora(evento: MouseEvent) {
      if (containerRef.current && !containerRef.current.contains(evento.target as Node)) {
        setAberto(false);
        setFiltrando(false);
        if (correspondenciaExata && correspondenciaExata !== valor) {
          aoAlterar(correspondenciaExata);
        }
      }
    }
    document.addEventListener("mousedown", aoClicarFora);
    return () => document.removeEventListener("mousedown", aoClicarFora);
  }, [aberto, correspondenciaExata, valor, aoAlterar]);

  const podeCriarNova = valor.trim().length > 0 && !correspondenciaExata;

  return (
    <div ref={containerRef} className="relative">
      <div className="relative">
        <input
          id={id}
          type="text"
          role="combobox"
          aria-expanded={aberto}
          aria-autocomplete="list"
          value={valor}
          disabled={disabled}
          required={required}
          placeholder={placeholder}
          onFocus={() => {
            setFiltrando(false);
            setAberto(true);
          }}
          onChange={(evento) => {
            aoAlterar(evento.target.value);
            setFiltrando(true);
            setAberto(true);
          }}
          onKeyDown={(evento) => {
            if (evento.key === "Escape") {
              setAberto(false);
              setFiltrando(false);
            } else if (evento.key === "Enter" && aberto) {
              if (correspondenciaExata) {
                evento.preventDefault();
                aoAlterar(correspondenciaExata);
                setAberto(false);
                setFiltrando(false);
              } else if (podeCriarNova) {
                evento.preventDefault();
                aoAlterar(valor.trim());
                setAberto(false);
                setFiltrando(false);
              }
            }
          }}
          className="h-10 w-full rounded-xl border border-marfim-200 bg-white pr-9 pl-3 text-sm text-mineral-950 placeholder:text-mineral-400 focus:border-indigo-400 focus:ring-2 focus:ring-indigo-100 focus:outline-hidden disabled:cursor-not-allowed disabled:bg-marfim-100/60"
        />
        <button
          type="button"
          tabIndex={-1}
          disabled={disabled}
          aria-label="Alternar lista de categorias"
          onClick={() => {
            setFiltrando(false);
            setAberto((prev) => !prev);
          }}
          className="absolute top-1/2 right-2.5 -translate-y-1/2 cursor-pointer text-mineral-400 hover:text-mineral-600 disabled:cursor-not-allowed"
        >
          <ChevronDown
            className={combinarClasses("h-4 w-4 transition-transform", aberto && "rotate-180")}
            aria-hidden="true"
          />
        </button>
      </div>

      {aberto && (opcoesFiltradas.length > 0 || podeCriarNova) ? (
        <ul
          role="listbox"
          className="absolute z-30 mt-1.5 max-h-52 w-full overflow-y-auto rounded-xl border border-marfim-200 bg-white p-1 shadow-lg"
        >
          {opcoesFiltradas.map((opcao) => {
            const selecionada = normalizarTextoBusca(opcao) === termoNormalizado;
            return (
              <li key={opcao} role="option" aria-selected={selecionada}>
                <button
                  type="button"
                  onMouseDown={(evento) => evento.preventDefault()}
                  onClick={() => {
                    aoAlterar(opcao);
                    setAberto(false);
                    setFiltrando(false);
                  }}
                  className={combinarClasses(
                    "flex w-full cursor-pointer items-center justify-between rounded-lg px-2.5 py-2 text-left text-xs transition-colors",
                    selecionada
                      ? "bg-indigo-50 font-semibold text-indigo-800"
                      : "text-mineral-700 hover:bg-marfim-100",
                  )}
                >
                  <span className="truncate">{opcao}</span>
                  {selecionada ? (
                    <Check className="h-3.5 w-3.5 shrink-0 text-indigo-600" aria-hidden="true" />
                  ) : null}
                </button>
              </li>
            );
          })}

          {podeCriarNova ? (
            <li role="option" aria-selected={false}>
              <button
                type="button"
                onMouseDown={(evento) => evento.preventDefault()}
                onClick={() => {
                  aoAlterar(valor.trim());
                  setAberto(false);
                }}
                className="flex w-full cursor-pointer items-center gap-1.5 rounded-lg border-t border-marfim-100 px-2.5 py-2 text-left text-xs font-medium text-indigo-700 hover:bg-indigo-50"
              >
                <Plus className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                <span className="truncate">Criar categoria &ldquo;{valor.trim()}&rdquo;</span>
              </button>
            </li>
          ) : null}
        </ul>
      ) : null}
    </div>
  );
}

