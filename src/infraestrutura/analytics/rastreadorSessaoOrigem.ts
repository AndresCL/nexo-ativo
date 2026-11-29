import type { CanalOrigemTrafego } from "@/dominio/analytics/tiposMetricasAgregadas";

export type PontoEntradaSessao = "vitrine" | "cartao_equipe" | "experiencia";

export interface AtribuicaoOrigemSessao {
  readonly canalOrigem: CanalOrigemTrafego;
  readonly pontoEntrada?: PontoEntradaSessao;
  readonly cartaoProfissionalId?: string;
  readonly qrCodeOrigem?: string;
}

const CHAVE_STORAGE_PREFIXO = "fluxo_atribuicao_origem_";

/**
 * Detecta a origem do visitante respeitando estritamente a privacidade (zero cookies persistentes).
 * Armazena temporariamente na sessionStorage da aba atual para manter a atribuição consistente
 * durante toda a navegação e conversão do microfluxo.
 */
export function obterOuDetectarOrigemSessao(organizacaoId: string): AtribuicaoOrigemSessao {
  if (typeof window === "undefined") {
    return { canalOrigem: "direto", pontoEntrada: "vitrine" };
  }

  const chave = `${CHAVE_STORAGE_PREFIXO}${organizacaoId}`;

  const entradaPermalink =
    /^#experiencia=e-[a-zA-Z0-9_-]+(?:\?|$)/.test(window.location.hash) ||
    /^#agenda-[a-zA-Z0-9_-]+(?:\?|$)/.test(window.location.hash);

  // 1. Analisa parâmetros da URL e Hash (sempre têm prioridade sobre a sessionStorage)
  const searchParams = new URLSearchParams(window.location.search);
  const hash = window.location.hash || "";
  const hashParams = hash.includes("?")
    ? new URLSearchParams(hash.slice(hash.indexOf("?") + 1))
    : null;

  const origemParam =
    searchParams.get("origem") ??
    hashParams?.get("origem") ??
    searchParams.get("utm_source") ??
    hashParams?.get("utm_source");

  const consultorParam =
    searchParams.get("consultor") ??
    hashParams?.get("consultor") ??
    searchParams.get("vendedor") ??
    hashParams?.get("vendedor");

  if (!entradaPermalink && !origemParam && !consultorParam) {
    try {
      const gravado = window.sessionStorage.getItem(chave);
      if (gravado) {
        const parsed = JSON.parse(gravado) as AtribuicaoOrigemSessao;
        if (parsed && parsed.canalOrigem) {
          return parsed;
        }
      }
    } catch {
      // sessionStorage indisponível ou bloqueado
    }
  }

  let canal: CanalOrigemTrafego = "direto";
  const cartaoId: string | undefined =
    consultorParam && /^[a-zA-Z0-9_-]{1,120}$/.test(consultorParam) ? consultorParam : undefined;
  const origemNormalizada = origemParam?.toLowerCase();

  if (origemNormalizada === "qrcode" || origemNormalizada === "qr") {
    canal = "qrcode";
  } else if (
    origemNormalizada === "instagram" ||
    origemNormalizada === "ig" ||
    origemNormalizada?.includes("instagram")
  ) {
    canal = "instagram";
  } else if (
    origemNormalizada === "whatsapp" ||
    origemNormalizada === "wa" ||
    origemNormalizada?.includes("whatsapp")
  ) {
    canal = "whatsapp";
  } else if (origemNormalizada === "google") {
    canal = "google";
  } else if (origemNormalizada === "cartao_equipe" || consultorParam) {
    canal = "cartao_equipe";
  } else if (entradaPermalink || origemNormalizada === "permalink") {
    canal = "permalink";
  } else {
    // 2. Se não houver parâmetro explícito, verifica o cabeçalho referrer do navegador
    const referrer = (document.referrer || "").toLowerCase();
    if (referrer.includes("instagram.com") || referrer.includes("l.instagram.com")) {
      canal = "instagram";
    } else if (referrer.includes("whatsapp.com") || referrer.includes("wa.me")) {
      canal = "whatsapp";
    } else if (
      referrer.includes("google.com") ||
      referrer.includes("google.com.br") ||
      referrer.includes("android-app://com.google.android.googlequicksearchbox")
    ) {
      canal = "google";
    }
  }

  const pontoEntrada: PontoEntradaSessao = entradaPermalink
    ? "experiencia"
    : consultorParam || window.location.pathname.includes("/equipe/")
      ? "cartao_equipe"
      : "vitrine";

  const qrCodeContent =
    canal === "qrcode"
      ? (searchParams.get("utm_content") ?? hashParams?.get("utm_content") ?? "vitrine")
      : undefined;

  const resultado: AtribuicaoOrigemSessao = {
    canalOrigem: canal,
    pontoEntrada,
    ...(cartaoId ? { cartaoProfissionalId: cartaoId } : {}),
    ...(qrCodeContent && /^[a-zA-Z0-9_-]{1,120}$/.test(qrCodeContent)
      ? { qrCodeOrigem: qrCodeContent }
      : {}),
  };

  try {
    window.sessionStorage.setItem(chave, JSON.stringify(resultado));
  } catch {
    // Silencioso
  }

  return resultado;
}

/**
 * Permite definir ou atualizar explicitamente a atribuição de origem na sessão atual
 * (por exemplo, quando o visitante acessa diretamente o Cartão VIP de um consultor).
 */
export function gravarAtribuicaoOrigem(
  organizacaoId: string,
  atribuicao: AtribuicaoOrigemSessao,
): void {
  if (typeof window === "undefined") {
    return;
  }

  const chave = `${CHAVE_STORAGE_PREFIXO}${organizacaoId}`;
  try {
    window.sessionStorage.setItem(chave, JSON.stringify(atribuicao));
  } catch {
    // Silencioso
  }
}
