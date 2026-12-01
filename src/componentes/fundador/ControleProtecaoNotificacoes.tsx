"use client";
import { useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import type { PoliticaProtecao } from "@/dominio/notificacoes/politicaProtecao";
import { Botao } from "@/componentes/interface/Botao";

export function ControleProtecaoNotificacoes({
  organizacaoId,
  politica,
  suspenso,
}: {
  organizacaoId: string | null;
  politica: PoliticaProtecao;
  suspenso: boolean;
}) {
  const router = useRouter();
  const [limites, setLimites] = useState(politica);
  const [pausado, setPausado] = useState(suspenso);
  const [justificativa, setJustificativa] = useState("");
  const [salvando, setSalvando] = useState(false);
  const [mensagem, setMensagem] = useState("");
  async function salvar(evento: FormEvent) {
    evento.preventDefault();
    setSalvando(true);
    setMensagem("");
    try {
      const resposta = await fetch("/api/fundador/protecao-notificacoes", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          organizacaoId,
          politica: limites,
          suspenso: pausado,
          justificativa,
        }),
      });
      if (!resposta.ok) throw new Error((await resposta.json()).erro ?? "Falha ao salvar.");
      setMensagem("Proteção atualizada. Avisos já bloqueados não serão reenviados.");
      router.refresh();
    } catch (erro) {
      setMensagem(erro instanceof Error ? erro.message : "Falha ao salvar.");
    } finally {
      setSalvando(false);
    }
  }
  return (
    <form onSubmit={salvar} className="space-y-4 rounded-xl border p-5">
      <fieldset disabled={salvando} className="space-y-4">
        <legend className="font-semibold">Limites de {organizacaoId ?? "toda a plataforma"}</legend>
        <p className="text-sm">
          As cotas globais e do cliente são aplicadas juntas. Zero bloqueia o envio. Cada tentativa
          consome cota, inclusive falhas.
        </p>
        <div className="grid gap-4 sm:grid-cols-3">
          {(["hora", "dia", "mes"] as const).map((periodo) => (
            <label key={periodo}>
              WhatsApp por {periodo === "mes" ? "mês" : periodo}
              <input
                type="number"
                min={0}
                max={periodo === "hora" ? 100000 : periodo === "dia" ? 1000000 : 10000000}
                required
                className="mt-1 block w-full rounded border p-2"
                value={limites.cotasWhatsapp[periodo]}
                onChange={(e) =>
                  setLimites({
                    ...limites,
                    cotasWhatsapp: { ...limites.cotasWhatsapp, [periodo]: Number(e.target.value) },
                  })
                }
              />
            </label>
          ))}
        </div>
        {(
          [
            ["submissoesPorMinuto", "Formulários por minuto", 10000],
            ["submissoesPorHora", "Formulários por hora", 100000],
            ...(organizacaoId === null
              ? ([
                  ["origemPorMinuto", "Formulários por origem/minuto", 100],
                  ["origemPorHora", "Formulários por origem/hora", 1000],
                ] as const)
              : []),
          ] as const
        ).map(([campo, rotulo, max]) => (
          <label key={campo} className="block">
            {rotulo}
            <input
              type="number"
              required
              min={1}
              max={max}
              value={limites[campo]}
              className="mt-1 block rounded border p-2"
              onChange={(e) => setLimites({ ...limites, [campo]: Number(e.target.value) })}
            />
          </label>
        ))}
        <label className="flex gap-2">
          <input type="checkbox" checked={pausado} onChange={(e) => setPausado(e.target.checked)} />
          Suspender envios de WhatsApp
        </label>
        <label className="block">
          Justificativa obrigatória para auditoria
          <textarea
            required
            minLength={5}
            maxLength={300}
            value={justificativa}
            onChange={(e) => setJustificativa(e.target.value)}
            className="mt-1 block w-full rounded border p-2"
          />
        </label>
        <Botao type="submit" carregando={salvando}>
          Salvar proteção
        </Botao>
      </fieldset>
      {mensagem && <p role="status">{mensagem}</p>}
    </form>
  );
}
