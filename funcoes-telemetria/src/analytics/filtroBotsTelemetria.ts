const PADROES_BOTS = [
  "bot",
  "crawler",
  "spider",
  "slurp",
  "googlebot",
  "bingbot",
  "yandex",
  "baiduspider",
  "duckduckbot",
  "facebookexternalhit",
  "facebot",
  "whatsapp",
  "telegrambot",
  "twitterbot",
  "linkedinbot",
  "headlesschrome",
  "lighthouse",
  "pingdom",
  "uptimerobot",
  "python-requests",
  "curl/",
  "wget/",
];

/**
 * Identifica crawlers e bots automatizados conhecidos pelo User-Agent
 * para evitar custos desnecessários de GeoIP/Firestore e distorção de métricas.
 */
export function ehUserAgentBot(userAgentBruto: unknown): boolean {
  if (typeof userAgentBruto !== "string" || userAgentBruto.trim().length === 0) {
    return false;
  }

  const ua = userAgentBruto.toLowerCase();
  return PADROES_BOTS.some((padrao) => ua.includes(padrao));
}

