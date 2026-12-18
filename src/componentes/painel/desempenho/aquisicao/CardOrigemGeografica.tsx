"use client";

import { useMemo, useState } from "react";
import { Globe, Info, MapPin } from "lucide-react";
import {
  consolidarMetricasGeograficas,
  type MetricasGeograficasDiarias,
} from "@/dominio/analytics/tiposMetricasGeograficas";
import { combinarClasses } from "@/utilitarios/combinarClasses";

export interface PropriedadesCardOrigemGeografica {
  readonly historicoGeografico: readonly MetricasGeograficasDiarias[];
}

type ModoVisaoGeografica = "cidades" | "paises";

const LIMITE_EXIBICAO = 10;

export function CardOrigemGeografica({
  historicoGeografico,
}: PropriedadesCardOrigemGeografica) {
  const [modoVisao, setModoVisao] = useState<ModoVisaoGeografica>("cidades");

  const resumo = useMemo(
    () => consolidarMetricasGeograficas(historicoGeografico),
    [historicoGeografico],
  );

  const itensAtivos = useMemo(() => {
    const lista = modoVisao === "cidades" ? resumo.cidades : resumo.paises;
    return lista.slice(0, LIMITE_EXIBICAO);
  }, [modoVisao, resumo]);

  const maximoSessoes = useMemo(
    () => Math.max(...itensAtivos.map((item) => item.sessoesUnicas), 1),
    [itensAtivos],
  );

  return (
    <section
      aria-labelledby="titulo-origem-geografica"
      className="rounded-2xl border border-marfim-200/90 bg-white p-5 shadow-xs sm:p-6"
    >
      <div className="flex flex-wrap items-start justify-between gap-4 border-b border-marfim-200/70 pb-4">
        <div className="min-w-0 flex-1">
          <div className="flex items-center gap-2">
            <span className="inline-flex h-8 w-8 items-center justify-center rounded-xl bg-marfim-100 text-mineral-800">
              {modoVisao === "cidades" ? (
                <MapPin className="h-4 w-4" aria-hidden="true" />
              ) : (
                <Globe className="h-4 w-4" aria-hidden="true" />
              )}
            </span>
            <div>
              <h2
                id="titulo-origem-geografica"
                className="text-sm font-bold tracking-tight text-mineral-950 sm:text-base"
              >
                Origem Geográfica
              </h2>
              <p className="text-xs text-mineral-600">
                Sessões únicas agrupadas por localização aproximada de rede.
              </p>
            </div>
          </div>
        </div>

        <div
          role="tablist"
          aria-label="Agrupamento geográfico"
          className="inline-flex rounded-xl border border-slate-200/80 bg-slate-50/80 p-1"
        >
          <button
            type="button"
            role="tab"
            aria-selected={modoVisao === "cidades"}
            onClick={() => setModoVisao("cidades")}
            className={combinarClasses(
              "cursor-pointer rounded-lg px-3 py-1.5 text-xs font-semibold transition-all",
              modoVisao === "cidades"
                ? "bg-white text-mineral-950 shadow-xs ring-1 ring-slate-200/80"
                : "text-mineral-600 hover:text-mineral-950",
            )}
          >
            Cidades
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={modoVisao === "paises"}
            onClick={() => setModoVisao("paises")}
            className={combinarClasses(
              "cursor-pointer rounded-lg px-3 py-1.5 text-xs font-semibold transition-all",
              modoVisao === "paises"
                ? "bg-white text-mineral-950 shadow-xs ring-1 ring-slate-200/80"
                : "text-mineral-600 hover:text-mineral-950",
            )}
          >
            Países
          </button>
        </div>
      </div>

      {itensAtivos.length === 0 ? (
        <div className="flex flex-col items-center justify-center gap-2 py-10 text-center">
          <MapPin className="h-6 w-6 text-mineral-400" aria-hidden="true" />
          <p className="text-xs font-medium text-mineral-700">
            Ainda não há acessos com localização registrada neste período.
          </p>
          <p className="max-w-md text-[11px] text-mineral-500">
            Os dados passam a aparecer automaticamente conforme novos visitantes acessarem sua
            vitrine ou cartões.
          </p>
        </div>
      ) : (
        <div className="mt-4 space-y-3">
          {itensAtivos.map((item, indice) => {
            const larguraBarra = Math.max(4, Math.round((item.sessoesUnicas / maximoSessoes) * 100));
            return (
              <div key={item.chave} className="space-y-1.5">
                <div className="flex items-baseline justify-between gap-3 text-xs">
                  <div className="flex min-w-0 items-baseline gap-2">
                    <span className="w-4 shrink-0 text-[11px] font-semibold text-mineral-400 tabular-nums">
                      {indice + 1}.
                    </span>
                    <span className="truncate font-semibold text-mineral-900">{item.rotulo}</span>
                    {item.subtitulo ? (
                      <span className="truncate text-[11px] text-mineral-500">
                        {item.subtitulo}
                      </span>
                    ) : null}
                  </div>
                  <div className="flex shrink-0 items-baseline gap-2 tabular-nums">
                    <span className="font-bold text-mineral-950">
                      {item.sessoesUnicas.toLocaleString("pt-BR")}
                    </span>
                    <span className="w-11 text-right text-[11px] text-mineral-500">
                      {item.percentual.toFixed(1).replace(".", ",")}%
                    </span>
                  </div>
                </div>
                <div className="h-1.5 w-full overflow-hidden rounded-full bg-marfim-100">
                  <div
                    className="h-full rounded-full bg-emerald-600/80 transition-all duration-300"
                    style={{ width: `${larguraBarra}%` }}
                  />
                </div>
              </div>
            );
          })}
        </div>
      )}

      <footer className="mt-5 flex flex-wrap items-center justify-between gap-2 border-t border-marfim-200/70 pt-3 text-[11px] text-mineral-500">
        <span className="inline-flex items-center gap-1.5">
          <Info className="h-3.5 w-3.5 shrink-0 text-mineral-400" aria-hidden="true" />
          Localização aproximada pela rede do visitante (IP descartado em memória).
        </span>
        <a
          href="https://db-ip.com"
          target="_blank"
          rel="noopener noreferrer"
          className="underline decoration-mineral-300 underline-offset-2 hover:text-mineral-800"
        >
          Geolocalização por DB-IP
        </a>
      </footer>
    </section>
  );
}

