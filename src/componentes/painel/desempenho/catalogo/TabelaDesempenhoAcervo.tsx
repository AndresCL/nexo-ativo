"use client";

import { useMemo, useState } from "react";
import { Eye, Heart, Package, Send, Wrench } from "lucide-react";
import {
  agruparHistoricoDiarioAcervo,
  filtrarItensAcervoPorPeriodo,
  type ItemDesempenhoAcervo,
  type PontoDiarioAcervo,
} from "@/dominio/analytics/consolidadorDesempenhoAcervo";
import { CartaoSuperficie } from "@/componentes/interface/CartaoSuperficie";
import { combinarClasses } from "@/utilitarios/combinarClasses";
import { GraficoLinhaDesempenhoAcervo } from "./GraficoLinhaDesempenhoAcervo";

type FiltroTipoAcervo = "todos" | "produtos" | "servicos";
type CriterioOrdenacao = "visualizacoes" | "curtidas" | "compartilhamentos";

export interface PropriedadesTabelaDesempenhoAcervo {
  readonly itens: readonly ItemDesempenhoAcervo[];
  readonly historicoDiario?: readonly PontoDiarioAcervo[];
  readonly mesSelecionado?: string;
}

export function TabelaDesempenhoAcervo({
  itens,
  historicoDiario = [],
  mesSelecionado = "todos",
}: PropriedadesTabelaDesempenhoAcervo) {
  const [filtroTipo, setFiltroTipo] = useState<FiltroTipoAcervo>("todos");
  const [ordenacao, setOrdenacao] = useState<CriterioOrdenacao>("visualizacoes");

  const possuiProdutos = useMemo(() => itens.some((i) => i.tipo === "produtos"), [itens]);
  const possuiServicos = useMemo(() => itens.some((i) => i.tipo === "servicos"), [itens]);

  const itensNoPeriodo = useMemo(
    () => filtrarItensAcervoPorPeriodo(itens, mesSelecionado),
    [itens, mesSelecionado],
  );

  const itensFiltrados = useMemo(() => {
    const base =
      filtroTipo === "todos"
        ? itensNoPeriodo
        : itensNoPeriodo.filter((item) => item.tipo === filtroTipo);
    return [...base].sort(
      (a, b) =>
        b[ordenacao] - a[ordenacao] ||
        b.visualizacoes - a.visualizacoes ||
        a.nome.localeCompare(b.nome, "pt-BR"),
    );
  }, [itensNoPeriodo, filtroTipo, ordenacao]);

  const totais = useMemo(
    () =>
      itensFiltrados.reduce(
        (acc, item) => ({
          visualizacoes: acc.visualizacoes + item.visualizacoes,
          visualizacoesUnicas: acc.visualizacoesUnicas + item.visualizacoesUnicas,
          curtidas: acc.curtidas + item.curtidas,
          compartilhamentos: acc.compartilhamentos + item.compartilhamentos,
        }),
        { visualizacoes: 0, visualizacoesUnicas: 0, curtidas: 0, compartilhamentos: 0 },
      ),
    [itensFiltrados],
  );

  const pontosGrafico = useMemo(
    () => agruparHistoricoDiarioAcervo(historicoDiario, filtroTipo, mesSelecionado),
    [historicoDiario, filtroTipo, mesSelecionado],
  );

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <div className="flex flex-wrap items-center gap-2">
            <h2 className="text-lg font-semibold tracking-tight text-mineral-950">
              Desempenho de Produtos e Serviços
            </h2>
            <span className="rounded-full border border-slate-200 bg-slate-100 px-2.5 py-0.5 text-[10px] font-semibold text-mineral-600">
              {mesSelecionado === "todos" ? "Todos os períodos" : mesSelecionado}
            </span>
          </div>
          <p className="mt-0.5 text-xs text-mineral-500">
            Visualizações no reel e detalhe do item, curtidas e compartilhamentos por produto ou serviço.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {possuiProdutos && possuiServicos ? (
            <div className="flex items-center rounded-lg border border-slate-200 bg-slate-50 p-0.5 text-xs">
              {(
                [
                  { id: "todos", rotulo: "Todos" },
                  { id: "produtos", rotulo: "Produtos" },
                  { id: "servicos", rotulo: "Serviços" },
                ] as const
              ).map((op) => (
                <button
                  key={op.id}
                  type="button"
                  onClick={() => setFiltroTipo(op.id)}
                  className={combinarClasses(
                    "cursor-pointer rounded-md px-2.5 py-1 font-medium transition-colors",
                    filtroTipo === op.id
                      ? "bg-white text-mineral-950 shadow-xs"
                      : "text-mineral-600 hover:text-mineral-950",
                  )}
                >
                  {op.rotulo}
                </button>
              ))}
            </div>
          ) : null}

          <select
            aria-label="Ordenar por métrica"
            value={ordenacao}
            onChange={(e) => setOrdenacao(e.target.value as CriterioOrdenacao)}
            className="h-8 rounded-lg border border-slate-200 bg-white px-2.5 text-xs font-medium text-mineral-700 focus:border-indigo-400 focus:outline-hidden"
          >
            <option value="visualizacoes">Mais visualizados</option>
            <option value="curtidas">Mais curtidos</option>
            <option value="compartilhamentos">Mais compartilhados</option>
          </select>
        </div>
      </div>

      {/* Cards de resumo */}
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
        <CartaoSuperficie className="rounded-2xl border border-marfim-200 p-4 shadow-xs">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-mineral-500">Visualizações</span>
            <Eye className="h-4 w-4 text-indigo-500" aria-hidden="true" />
          </div>
          <p className="mt-2 text-2xl font-bold tracking-tight text-mineral-950 tabular-nums">
            {totais.visualizacoes.toLocaleString("pt-BR")}
          </p>
          <p className="mt-0.5 text-[11px] font-medium text-mineral-500 tabular-nums">
            {totais.visualizacoesUnicas.toLocaleString("pt-BR")} únicas
          </p>
        </CartaoSuperficie>

        <CartaoSuperficie className="rounded-2xl border border-marfim-200 p-4 shadow-xs">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-mineral-500">Curtidas</span>
            <Heart className="h-4 w-4 text-rose-500" aria-hidden="true" />
          </div>
          <p className="mt-2 text-2xl font-bold tracking-tight text-mineral-950 tabular-nums">
            {totais.curtidas.toLocaleString("pt-BR")}
          </p>
        </CartaoSuperficie>

        <CartaoSuperficie className="rounded-2xl border border-marfim-200 p-4 shadow-xs">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-mineral-500">Compartilhamentos</span>
            <Send className="h-4 w-4 text-emerald-600" aria-hidden="true" />
          </div>
          <p className="mt-2 text-2xl font-bold tracking-tight text-mineral-950 tabular-nums">
            {totais.compartilhamentos.toLocaleString("pt-BR")}
          </p>
        </CartaoSuperficie>
      </div>

      {/* Gráfico de linha por dia */}
      <GraficoLinhaDesempenhoAcervo pontos={pontosGrafico} />

      {/* Ranking de itens */}
      {itensFiltrados.length === 0 ? (
        <CartaoSuperficie className="rounded-2xl border-dashed p-8 text-center shadow-none">
          <p className="text-sm font-medium text-mineral-700">
            Nenhum produto ou serviço cadastrado ainda.
          </p>
        </CartaoSuperficie>
      ) : (
        <CartaoSuperficie className="overflow-hidden rounded-2xl border border-marfim-200 p-0 shadow-xs">
          <div className="overflow-x-auto">
            <table className="w-full border-collapse text-left text-xs">
              <thead>
                <tr className="border-b border-marfim-200 bg-slate-50/70 text-[11px] font-semibold tracking-wide text-mineral-500 uppercase">
                  <th className="px-4 py-3">Item</th>
                  <th className="px-3 py-3 text-right">Visualizações</th>
                  <th className="px-3 py-3 text-right">Curtidas</th>
                  <th className="px-4 py-3 text-right">Compartilhamentos</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-marfim-100">
                {itensFiltrados.map((item) => (
                  <tr key={`${item.tipo}_${item.id}`} className="hover:bg-slate-50/50">
                    <td className="px-4 py-3">
                      <div className="flex items-center gap-2.5">
                        <span
                          className={combinarClasses(
                            "flex h-8 w-8 shrink-0 items-center justify-center rounded-lg",
                            item.tipo === "produtos"
                              ? "bg-indigo-50 text-indigo-600"
                              : "bg-sky-50 text-sky-600",
                          )}
                        >
                          {item.tipo === "produtos" ? (
                            <Package className="h-4 w-4" aria-hidden="true" />
                          ) : (
                            <Wrench className="h-4 w-4" aria-hidden="true" />
                          )}
                        </span>
                        <div className="min-w-0">
                          <div className="flex items-center gap-1.5">
                            <span className="truncate font-semibold text-mineral-950">
                              {item.nome}
                            </span>
                            {!item.ativo ? (
                              <span className="rounded-full bg-marfim-100 px-1.5 py-0.5 text-[10px] font-medium text-mineral-500">
                                Oculto
                              </span>
                            ) : null}
                          </div>
                          {item.categoria ? (
                            <p className="truncate text-[11px] text-mineral-500">
                              {item.categoria}
                            </p>
                          ) : null}
                        </div>
                      </div>
                    </td>
                    <td className="px-3 py-3 text-right tabular-nums">
                      <div className="font-semibold text-mineral-900">
                        {item.visualizacoes.toLocaleString("pt-BR")}
                      </div>
                      <div className="text-[10px] font-medium text-mineral-500">
                        {item.visualizacoesUnicas.toLocaleString("pt-BR")} únicas
                      </div>
                    </td>
                    <td className="px-3 py-3 text-right font-semibold text-mineral-900 tabular-nums">
                      {item.curtidas.toLocaleString("pt-BR")}
                    </td>
                    <td className="px-4 py-3 text-right font-semibold text-mineral-900 tabular-nums">
                      {item.compartilhamentos.toLocaleString("pt-BR")}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </CartaoSuperficie>
      )}
    </div>
  );
}

