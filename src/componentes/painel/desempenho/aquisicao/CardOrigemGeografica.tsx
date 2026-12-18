"use client";

import { useMemo, useState } from "react";
import { Globe, Info, MapPin } from "lucide-react";
import {
  agruparMetricasPorPais,
  consolidarMetricasGeograficas,
  type MetricasGeograficasDiarias,
} from "@/dominio/analytics/tiposMetricasGeograficas";

export interface PropriedadesCardOrigemGeografica {
  readonly historicoGeografico: readonly MetricasGeograficasDiarias[];
}

const LIMITE_PAISES_INICIAL = 5;
const LIMITE_CIDADES_POR_PAIS = 5;

const PALETA_CORES_PAISES = [
  "#6366F1", // Índigo
  "#0EA5E9", // Azul céu
  "#F59E0B", // Âmbar
  "#EC4899", // Rosa
  "#8B5CF6", // Violeta
  "#14B8A6", // Turquesa
  "#64748B", // Ardósia
] as const;

function obterCorPais(indice: number): string {
  return PALETA_CORES_PAISES[indice % PALETA_CORES_PAISES.length] ?? "#64748B";
}

export function CardOrigemGeografica({
  historicoGeografico,
}: PropriedadesCardOrigemGeografica) {
  const [mostrarTodosPaises, setMostrarTodosPaises] = useState(false);
  const [paisesExpandidos, setPaisesExpandidos] = useState<ReadonlySet<string>>(new Set());

  const resumo = useMemo(
    () => consolidarMetricasGeograficas(historicoGeografico),
    [historicoGeografico],
  );

  const gruposPorPais = useMemo(() => agruparMetricasPorPais(resumo), [resumo]);

  const paisesVisiveis = useMemo(() => {
    if (mostrarTodosPaises) return gruposPorPais;
    return gruposPorPais.slice(0, LIMITE_PAISES_INICIAL);
  }, [gruposPorPais, mostrarTodosPaises]);

  function alternarCidadesPais(chavePais: string) {
    setPaisesExpandidos((anterior) => {
      const proximo = new Set(anterior);
      if (proximo.has(chavePais)) {
        proximo.delete(chavePais);
      } else {
        proximo.add(chavePais);
      }
      return proximo;
    });
  }

  return (
    <section aria-labelledby="titulo-origem-geografica" className="space-y-4">
      {/* Cabeçalho Flat da Seção (fora do card) */}
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h3
            id="titulo-origem-geografica"
            className="text-lg font-semibold tracking-tight text-mineral-950"
          >
            Origem Geográfica
          </h3>
          <p className="mt-1 text-xs text-mineral-500">
            Sessões únicas agrupadas por país e cidade aproximada de rede.
          </p>
        </div>

        <div className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs text-mineral-800 shadow-2xs">
          <Globe className="h-3.5 w-3.5 text-indigo-500" aria-hidden="true" />
          <span className="font-bold tabular-nums text-mineral-950">
            {resumo.totalSessoesComLocalizacao.toLocaleString("pt-BR")}
          </span>
          <span className="text-[11px] font-medium text-mineral-500">
            {resumo.totalSessoesComLocalizacao === 1 ? "sessão localizada" : "sessões localizadas"}
          </span>
        </div>
      </div>

      {/* Card Branco Flat */}
      <div className="space-y-5 overflow-hidden rounded-2xl border border-slate-200/80 bg-white p-5 shadow-2xs sm:p-6">
        {gruposPorPais.length === 0 ? (
          <div className="flex flex-col items-center justify-center gap-2 py-8 text-center">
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
          <>
            {/* Barra de distribuição segmentada por País */}
            <div className="space-y-1.5">
              <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                <span className="font-semibold text-mineral-900">Distribuição por País</span>
                <span className="font-medium tabular-nums text-mineral-500">
                  {gruposPorPais.length}{" "}
                  {gruposPorPais.length === 1 ? "país" : "países"} • {resumo.cidades.length}{" "}
                  {resumo.cidades.length === 1 ? "cidade" : "cidades"}
                </span>
              </div>
              <div className="flex h-2 w-full overflow-hidden rounded-full bg-slate-100">
                {gruposPorPais.map((grupo, indice) => (
                  <div
                    key={grupo.chave}
                    title={`${grupo.paisNome}: ${grupo.sessoesUnicas} (${grupo.percentual.toFixed(1).replace(".", ",")}%)`}
                    style={{
                      width: `${Math.max(2, grupo.percentual)}%`,
                      backgroundColor: obterCorPais(indice),
                    }}
                    className="h-full transition-all duration-300 first:rounded-l-full last:rounded-r-full"
                  />
                ))}
              </div>
            </div>

            {/* Lista agrupada por País + Top Cidades */}
            <div className="divide-y divide-slate-100">
              {paisesVisiveis.map((grupo, indice) => {
                const corPais = obterCorPais(indice);
                const expandido = paisesExpandidos.has(grupo.chave);
                const cidadesVisiveis = expandido
                  ? grupo.cidades
                  : grupo.cidades.slice(0, LIMITE_CIDADES_POR_PAIS);
                const cidadesOcultas = grupo.totalCidades - cidadesVisiveis.length;

                return (
                  <div key={grupo.chave} className="py-3.5 first:pt-0 last:pb-0">
                    {/* Linha do País */}
                    <div className="flex items-center justify-between gap-3 text-xs">
                      <div className="flex min-w-0 items-center gap-2">
                        <span
                          className="h-2.5 w-2.5 shrink-0 rounded-full"
                          style={{ backgroundColor: corPais }}
                          aria-hidden="true"
                        />
                        <span className="truncate font-semibold text-mineral-950">
                          {grupo.paisNome}
                        </span>
                        <span className="rounded bg-slate-100 px-1.5 py-0.5 text-[10px] font-semibold text-mineral-600">
                          {grupo.paisCodigo}
                        </span>
                      </div>
                      <div className="flex shrink-0 items-baseline gap-2 tabular-nums">
                        <span className="font-bold text-mineral-950">
                          {grupo.sessoesUnicas.toLocaleString("pt-BR")}
                        </span>
                        <span className="w-11 text-right text-[11px] text-mineral-500">
                          {grupo.percentual.toFixed(1).replace(".", ",")}%
                        </span>
                      </div>
                    </div>

                    {/* Sub-lista compacta das Cidades daquele País */}
                    {cidadesVisiveis.length > 0 ? (
                      <div className="mt-2.5 ml-4.5 space-y-1.5 border-l-2 border-slate-100 pl-3">
                        {cidadesVisiveis.map((cidade) => (
                          <div
                            key={cidade.chave}
                            className="flex items-baseline justify-between gap-3 text-[11px]"
                          >
                            <div className="flex min-w-0 items-baseline gap-1.5">
                              <span className="truncate font-medium text-mineral-800">
                                {cidade.rotulo}
                              </span>
                              {cidade.regiao ? (
                                <span className="truncate text-mineral-400">
                                  • {cidade.regiao}
                                </span>
                              ) : null}
                            </div>
                            <div className="flex shrink-0 items-baseline gap-2 tabular-nums">
                              <span className="font-semibold text-mineral-900">
                                {cidade.sessoesUnicas.toLocaleString("pt-BR")}
                              </span>
                              <span className="w-11 text-right text-mineral-400">
                                {cidade.percentual.toFixed(1).replace(".", ",")}%
                              </span>
                            </div>
                          </div>
                        ))}

                        {cidadesOcultas > 0 || (expandido && grupo.totalCidades > LIMITE_CIDADES_POR_PAIS) ? (
                          <button
                            type="button"
                            onClick={() => alternarCidadesPais(grupo.chave)}
                            className="cursor-pointer pt-0.5 text-[11px] font-medium text-indigo-600 hover:text-indigo-800"
                          >
                            {expandido
                              ? "Mostrar menos cidades"
                              : `+ ${cidadesOcultas} ${cidadesOcultas === 1 ? "outra cidade" : "outras cidades"}`}
                          </button>
                        ) : null}
                      </div>
                    ) : null}
                  </div>
                );
              })}
            </div>

            {gruposPorPais.length > LIMITE_PAISES_INICIAL ? (
              <div className="flex justify-center pt-1">
                <button
                  type="button"
                  onClick={() => setMostrarTodosPaises((v) => !v)}
                  className="cursor-pointer rounded-lg border border-slate-200 bg-slate-50 px-3 py-1.5 text-[11px] font-semibold text-mineral-700 hover:bg-slate-100"
                >
                  {mostrarTodosPaises
                    ? "Mostrar apenas Top 5 países"
                    : `Ver todos os ${gruposPorPais.length} países`}
                </button>
              </div>
            ) : null}
          </>
        )}

        <footer className="flex flex-wrap items-center justify-between gap-2 border-t border-slate-100 pt-3 text-[11px] text-mineral-500">
          <span className="inline-flex items-center gap-1.5">
            <Info className="h-3.5 w-3.5 shrink-0 text-mineral-400" aria-hidden="true" />
            Localização estimada pela rede do visitante (sem GPS e sem armazenar IP); em redes móveis, pode refletir a cidade central da operadora.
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
      </div>
    </section>
  );
}
