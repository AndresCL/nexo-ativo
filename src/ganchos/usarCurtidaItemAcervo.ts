"use client";

import { useCallback, useEffect, useState } from "react";

interface EstadoCurtidaItem {
  readonly curtido: boolean;
  readonly total: number;
  readonly envios: number;
}

const TTL_CACHE_CURTIDAS_MS = 60_000;
const cacheCurtidasSessao = new Map<
  string,
  { readonly total: number; readonly envios: number; readonly expiraEm: number }
>();

function chaveLocalStorage(organizacaoId: string, tipo: "produtos" | "servicos", itemId: string) {
  return `nexo:curtida:${organizacaoId}:${tipo}:${itemId}`;
}

export function useCurtidaItemAcervo(
  organizacaoId: string,
  tipo: "produtos" | "servicos",
  itemId: string | null,
) {
  const [estado, setEstado] = useState<EstadoCurtidaItem>({ curtido: false, total: 0, envios: 0 });
  const [enviando, setEnviando] = useState(false);

  useEffect(() => {
    if (!itemId || !organizacaoId) return;
    let cancelado = false;

    const chave = chaveLocalStorage(organizacaoId, tipo, itemId);
    const curtidoLocal =
      typeof window !== "undefined" && window.localStorage.getItem(chave) === "1";

    const emCache = cacheCurtidasSessao.get(chave);
    if (emCache && emCache.expiraEm > Date.now()) {
      setEstado({
        curtido: emCache.total === 0 ? false : curtidoLocal,
        total: emCache.total,
        envios: emCache.envios,
      });
      return;
    }

    setEstado({ curtido: curtidoLocal, total: 0, envios: 0 });

    fetch(
      `/api/publico/acervo/engajamento?organizacaoId=${encodeURIComponent(organizacaoId)}&tipo=${tipo}&itemId=${encodeURIComponent(itemId)}`,
    )
      .then((res) => (res.ok ? res.json() : null))
      .then((dados: { total?: number; envios?: number } | null) => {
        if (!cancelado && dados) {
          const totalServidor = typeof dados.total === "number" ? dados.total : 0;
          const enviosServidor = typeof dados.envios === "number" ? dados.envios : 0;
          cacheCurtidasSessao.set(chave, {
            total: totalServidor,
            envios: enviosServidor,
            expiraEm: Date.now() + TTL_CACHE_CURTIDAS_MS,
          });
          const curtidoSincronizado = totalServidor === 0 ? false : curtidoLocal;
          if (totalServidor === 0 && curtidoLocal && typeof window !== "undefined") {
            window.localStorage.removeItem(chave);
          }
          setEstado({
            curtido: curtidoSincronizado,
            total: totalServidor,
            envios: enviosServidor,
          });
        }
      })
      .catch(() => {});

    return () => {
      cancelado = true;
    };
  }, [organizacaoId, tipo, itemId]);

  const alternarCurtida = useCallback(async () => {
    if (!itemId || !organizacaoId || enviando) return;
    const proximoCurtido = !estado.curtido;
    const delta = proximoCurtido ? 1 : -1;
    const chave = chaveLocalStorage(organizacaoId, tipo, itemId);

    setEstado((atual) => ({
      ...atual,
      curtido: proximoCurtido,
      total: Math.max(0, atual.total + delta),
    }));

    if (typeof window !== "undefined") {
      if (proximoCurtido) {
        window.localStorage.setItem(chave, "1");
      } else {
        window.localStorage.removeItem(chave);
      }
    }

    setEnviando(true);
    try {
      const resposta = await fetch("/api/publico/acervo/engajamento", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          organizacaoId,
          tipo,
          itemId,
          acao: proximoCurtido ? "curtir" : "descurtir",
        }),
      });
      if (resposta.ok) {
        const dados = (await resposta.json()) as { total?: number; envios?: number };
        setEstado((atual) => {
          const novoTotal = typeof dados.total === "number" ? dados.total : atual.total;
          const novosEnvios = typeof dados.envios === "number" ? dados.envios : atual.envios;
          cacheCurtidasSessao.set(chave, {
            total: novoTotal,
            envios: novosEnvios,
            expiraEm: Date.now() + TTL_CACHE_CURTIDAS_MS,
          });
          return {
            curtido: proximoCurtido,
            total: novoTotal,
            envios: novosEnvios,
          };
        });
      }
    } catch {
      // Mantém estado otimista em caso de oscilação de rede
    } finally {
      setEnviando(false);
    }
  }, [organizacaoId, tipo, itemId, enviando, estado.curtido]);

  const registrarEnvio = useCallback(async () => {
    if (!itemId || !organizacaoId) return;
    setEstado((atual) => ({ ...atual, envios: atual.envios + 1 }));
    try {
      const resposta = await fetch("/api/publico/acervo/engajamento", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          organizacaoId,
          tipo,
          itemId,
          acao: "compartilhar",
        }),
      });
      if (resposta.ok) {
        const dados = (await resposta.json()) as { envios?: number };
        if (typeof dados.envios === "number") {
          setEstado((atual) => ({ ...atual, envios: dados.envios! }));
        }
      }
    } catch {
      // Mantém contagem otimista
    }
  }, [organizacaoId, tipo, itemId]);

  return {
    curtido: estado.curtido,
    totalCurtidas: estado.total,
    totalEnvios: estado.envios,
    alternarCurtida,
    registrarEnvio,
  };
}

