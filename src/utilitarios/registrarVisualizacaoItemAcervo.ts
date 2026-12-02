"use client";

const COOLDOWN_VISUALIZACAO_TOTAL_MS = 20_000;
const ultimoRegistroPorChave = new Map<string, number>();

function chaveSessaoVisualizacao(
  organizacaoId: string,
  tipo: "produtos" | "servicos",
  itemId: string,
): string {
  return `nexo:vis_acervo:${organizacaoId}:${tipo}:${itemId}`;
}

/**
 * Registra visualização total (com cooldown de 20s por item para evitar spam de scroll)
 * e sinaliza `unica: true` na primeira visualização do item na sessão (via sessionStorage).
 * Ignora chamadas em modo prévia do painel.
 */
export function registrarVisualizacaoItemAcervo(
  organizacaoId: string,
  tipo: "produtos" | "servicos",
  itemId: string,
  modoPrevia: boolean,
): void {
  if (modoPrevia || !organizacaoId || !itemId || typeof window === "undefined") {
    return;
  }

  const chave = chaveSessaoVisualizacao(organizacaoId, tipo, itemId);
  const agora = Date.now();
  const ultimo = ultimoRegistroPorChave.get(chave) ?? 0;
  if (agora - ultimo < COOLDOWN_VISUALIZACAO_TOTAL_MS) {
    return;
  }
  ultimoRegistroPorChave.set(chave, agora);

  let unica = false;
  try {
    if (window.sessionStorage.getItem(chave) !== "1") {
      unica = true;
      window.sessionStorage.setItem(chave, "1");
    }
  } catch {
    unica = true;
  }

  void fetch("/api/publico/acervo/engajamento", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      organizacaoId,
      tipo,
      itemId,
      acao: "visualizar",
      unica,
    }),
    keepalive: true,
  }).catch(() => {});
}
