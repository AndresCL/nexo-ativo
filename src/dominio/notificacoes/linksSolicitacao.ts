/** O destino pós-login nunca pode sair do painel nem conter uma URL externa. */
export function normalizarDestinoPainel(destino: unknown): string {
  if (typeof destino !== "string" || !destino.startsWith("/painel")) return "/painel";
  if (/[\\\s\u0000-\u001f]/.test(destino) || destino.includes("%")) return "/painel";
  try {
    const url = new URL(destino, "https://nexoativo.com.br");
    return url.origin === "https://nexoativo.com.br" &&
      (url.pathname === "/painel" || url.pathname.startsWith("/painel/"))
      ? `${url.pathname}${url.search}`
      : "/painel";
  } catch {
    return "/painel";
  }
}

export function ehTokenSolicitacaoValido(token: string): boolean {
  return /^[a-f0-9]{8}-[a-f0-9]{4}-4[a-f0-9]{3}-[89ab][a-f0-9]{3}-[a-f0-9]{12}$/i.test(token);
}

export function caminhoSolicitacaoDireta(token: string): string {
  if (!ehTokenSolicitacaoValido(token)) throw new Error("Link de solicitação inválido.");
  return `/painel/solicitacoes/${token}`;
}
