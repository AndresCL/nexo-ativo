/** Valida a origem pública sem confiar no host interno ou em cabeçalhos encaminhados. */
export function origemNotificacoesPermitida(requisicao: Request): boolean {
  const origens = new Set([
    "https://nexoativo.com.br",
    "https://www.nexoativo.com.br",
    "https://nexo-ativo--nexo-ativo.us-east4.hosted.app",
  ]);
  try {
    const publica = new URL(process.env.NEXT_PUBLIC_URL_BASE_PUBLICA ?? "https://nexoativo.com.br");
    if (publica.protocol === "https:") origens.add(publica.origin);
    const interna = new URL(requisicao.url);
    if (
      process.env.NODE_ENV !== "production" &&
      ["localhost", "127.0.0.1", "[::1]"].includes(interna.hostname)
    ) {
      origens.add(interna.origin);
    }
  } catch {
    return false;
  }
  return origens.has(requisicao.headers.get("origin") ?? "");
}
