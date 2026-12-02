"use client";

import { useEffect, useMemo, useState } from "react";
import {
  CartesianGrid,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import type { PontoDiarioAcervoConsolidado } from "@/dominio/analytics/consolidadorDesempenhoAcervo";
import { CartaoSuperficie } from "@/componentes/interface/CartaoSuperficie";

export interface PropriedadesGraficoLinhaDesempenhoAcervo {
  readonly pontos: readonly PontoDiarioAcervoConsolidado[];
}

function formatarDiaCurto(dataIso: string): string {
  const [ano, mes, dia] = dataIso.split("-");
  if (!ano || !mes || !dia) return dataIso;
  return new Date(Number(ano), Number(mes) - 1, Number(dia)).toLocaleDateString("pt-BR", {
    day: "2-digit",
    month: "short",
  });
}

export function GraficoLinhaDesempenhoAcervo({
  pontos,
}: PropriedadesGraficoLinhaDesempenhoAcervo) {
  const [montado, setMontado] = useState(false);

  useEffect(() => {
    setMontado(true);
  }, []);

  const dados = useMemo(
    () =>
      pontos.map((p) => ({
        ...p,
        rotuloData: formatarDiaCurto(p.dataIso),
      })),
    [pontos],
  );

  return (
    <CartaoSuperficie className="rounded-2xl border border-marfim-200 p-4 shadow-xs sm:p-5">
      <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
        <div>
          <h3 className="text-sm font-semibold text-mineral-950">Evolução diária</h3>
          <p className="text-xs text-mineral-500">
            Visualizações, curtidas e compartilhamentos por dia.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-3 text-[11px] font-medium text-mineral-600">
          <span className="inline-flex items-center gap-1.5">
            <span className="h-2 w-2 rounded-full bg-indigo-600" />
            Visualizações
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="h-2 w-2 rounded-full bg-rose-500" />
            Curtidas
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="h-2 w-2 rounded-full bg-emerald-500" />
            Compartilhamentos
          </span>
        </div>
      </div>

      {dados.length === 0 ? (
        <div className="flex h-48 items-center justify-center rounded-xl border border-dashed border-marfim-200 text-xs text-mineral-500">
          Sem interações diárias registradas neste período ainda.
        </div>
      ) : !montado ? (
        <div className="h-56 w-full animate-pulse rounded-xl bg-slate-100" />
      ) : (
        <div className="h-56 w-full">
          <ResponsiveContainer width="100%" height="100%">
            <LineChart data={dados} margin={{ top: 8, right: 12, left: -16, bottom: 0 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" vertical={false} />
              <XAxis
                dataKey="rotuloData"
                tick={{ fontSize: 11, fill: "#64748B" }}
                tickLine={false}
                axisLine={false}
              />
              <YAxis
                allowDecimals={false}
                tick={{ fontSize: 11, fill: "#64748B" }}
                tickLine={false}
                axisLine={false}
              />
              <Tooltip
                contentStyle={{
                  borderRadius: "0.75rem",
                  borderColor: "#E2E8F0",
                  fontSize: "12px",
                }}
              />
              <Line
                type="monotone"
                dataKey="visualizacoes"
                name="Visualizações"
                stroke="#4F46E5"
                strokeWidth={2.25}
                dot={{ r: 3 }}
                activeDot={{ r: 5 }}
              />
              <Line
                type="monotone"
                dataKey="curtidas"
                name="Curtidas"
                stroke="#F43F5E"
                strokeWidth={2}
                dot={{ r: 3 }}
                activeDot={{ r: 5 }}
              />
              <Line
                type="monotone"
                dataKey="compartilhamentos"
                name="Compartilhamentos"
                stroke="#10B981"
                strokeWidth={2}
                dot={{ r: 3 }}
                activeDot={{ r: 5 }}
              />
            </LineChart>
          </ResponsiveContainer>
        </div>
      )}
    </CartaoSuperficie>
  );
}

