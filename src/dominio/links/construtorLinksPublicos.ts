import type { DefinicaoMicrofluxo } from "@/dominio/microfluxos/tiposMicrofluxo";
import { obterIdentificadorPublicoExperiencia } from "@/dominio/microfluxos/conclusaoMicrofluxo";

export type TipoPontoEntradaLink = "vitrine" | "profissional" | "experiencia";

export type CanalOrigemLink = "direto" | "instagram" | "whatsapp" | "google" | "qrcode";

export interface DefinicaoOrigemLink {
  readonly id: CanalOrigemLink;
  readonly rotulo: string;
  readonly descricaoCurta: string;
  readonly dicaRastreamento: string;
}

export const CATALOGO_ORIGENS_LINK: readonly DefinicaoOrigemLink[] = [
  {
    id: "direto",
    rotulo: "Direto",
    descricaoCurta: "Link limpo sem parâmetros extras",
    dicaRastreamento:
      "Ideal para envio avulso. Conta como Acesso Direto na Vitrine, Cartão VIP na Equipe ou Permalink em Experiências.",
  },
  {
    id: "instagram",
    rotulo: "Instagram",
    descricaoCurta: "Bio, stories e anúncios",
    dicaRastreamento:
      "Atribui os acessos e conversões ao canal Instagram em Desempenho & Conversão.",
  },
  {
    id: "whatsapp",
    rotulo: "WhatsApp",
    descricaoCurta: "Mensagens, grupos e status",
    dicaRastreamento:
      "Atribui os acessos e conversões ao canal WhatsApp em Desempenho & Conversão.",
  },
  {
    id: "google",
    rotulo: "Google",
    descricaoCurta: "Perfil da empresa e campanhas",
    dicaRastreamento:
      "Atribui os acessos e conversões ao canal Google em Desempenho & Conversão.",
  },
  {
    id: "qrcode",
    rotulo: "QR Code",
    descricaoCurta: "Balcão, impressos e crachás",
    dicaRastreamento:
      "Inclui rastreamento automático por destino para a aba de QR Codes em Desempenho & Conversão.",
  },
];

export type DestinoLinkPublico =
  | {
      readonly tipo: "vitrine";
    }
  | {
      readonly tipo: "profissional";
      readonly identificadorCartao: string;
      readonly nomeProfissional?: string;
    }
  | {
      readonly tipo: "experiencia";
      readonly experienciaId: string;
      readonly tituloExperiencia?: string;
    };

export interface ParametrosConstrucaoLinkPublico {
  readonly baseOrigem: string;
  readonly identificadorPublico: string;
  readonly destino: DestinoLinkPublico;
  readonly origem: CanalOrigemLink;
}

export interface LinkPublicoGerado {
  readonly url: string;
  readonly caminhoRelativo: string;
  readonly titulo: string;
  readonly descricao: string;
  readonly nomeArquivoQr: string;
  readonly utmContentQr: string;
}

interface DestinoResolvido {
  readonly caminhoBase: string;
  readonly titulo: string;
  readonly descricao: string;
  readonly nomeArquivoQr: string;
  readonly utmContentQr: string;
}

function resolverDestinoLink(
  identificadorPublico: string,
  destino: DestinoLinkPublico,
): DestinoResolvido {
  const orgCodificado = encodeURIComponent(identificadorPublico);

  if (destino.tipo === "profissional") {
    const cartaoCodificado = encodeURIComponent(destino.identificadorCartao);
    return {
      caminhoBase: `/${orgCodificado}/equipe/${cartaoCodificado}`,
      titulo: destino.nomeProfissional ?? "Cartão do Profissional",
      descricao: "Acesso direto à página e contatos do profissional.",
      nomeArquivoQr: `qrcode-${identificadorPublico}-${destino.identificadorCartao}`,
      utmContentQr: `profissional_${destino.identificadorCartao}`,
    };
  }

  if (destino.tipo === "experiencia") {
    const identificadorExperiencia = obterIdentificadorPublicoExperiencia(destino.experienciaId);
    const experienciaCodificada = encodeURIComponent(identificadorExperiencia);
    return {
      caminhoBase: `/${orgCodificado}/experiencias/${experienciaCodificada}`,
      titulo: destino.tituloExperiencia ?? "Experiência Interativa",
      descricao: "Abre diretamente a experiência selecionada.",
      nomeArquivoQr: `qrcode-${identificadorPublico}-fluxo-${destino.experienciaId}`,
      utmContentQr: `fluxo_${destino.experienciaId}`,
    };
  }

  return {
    caminhoBase: `/${orgCodificado}`,
    titulo: "Vitrine Principal",
    descricao: "Página inicial da sua vitrine digital com catálogo completo.",
    nomeArquivoQr: `qrcode-${identificadorPublico}-vitrine`,
    utmContentQr: "vitrine",
  };
}

function montarQueryOrigem(origem: CanalOrigemLink, utmContentQr: string): string {
  if (origem === "direto") {
    return "";
  }
  if (origem === "qrcode") {
    const params = new URLSearchParams({
      utm_source: "qrcode",
      utm_content: utmContentQr,
    });
    return `?${params.toString()}`;
  }
  const params = new URLSearchParams({ origem });
  return `?${params.toString()}`;
}

export function construirLinkPublico(
  parametros: ParametrosConstrucaoLinkPublico,
): LinkPublicoGerado {
  const baseLimpa = parametros.baseOrigem.replace(/\/+$/, "");
  const resolvido = resolverDestinoLink(parametros.identificadorPublico, parametros.destino);
  const query = montarQueryOrigem(parametros.origem, resolvido.utmContentQr);
  const caminhoRelativo = `${resolvido.caminhoBase}${query}`;

  return {
    url: `${baseLimpa}${caminhoRelativo}`,
    caminhoRelativo,
    titulo: resolvido.titulo,
    descricao: resolvido.descricao,
    nomeArquivoQr: resolvido.nomeArquivoQr,
    utmContentQr: resolvido.utmContentQr,
  };
}

/**
 * Filtra apenas experiências que possuem rota pública válida em /{org}/experiencias/{id},
 * evitando gerar links que retornariam 404.
 */
export function filtrarExperienciasComLinkPublico(
  microfluxos: readonly DefinicaoMicrofluxo[],
): readonly DefinicaoMicrofluxo[] {
  return microfluxos.filter(
    (item) =>
      item.ativo &&
      (!item.tipoAcao || item.tipoAcao === "microfluxo" || item.tipoAcao === "agenda"),
  );
}

export function ehCanalOrigemLinkValido(valor: string | null | undefined): valor is CanalOrigemLink {
  return (
    valor === "direto" ||
    valor === "instagram" ||
    valor === "whatsapp" ||
    valor === "google" ||
    valor === "qrcode"
  );
}

export function ehTipoPontoEntradaValido(
  valor: string | null | undefined,
): valor is TipoPontoEntradaLink {
  return valor === "vitrine" || valor === "profissional" || valor === "experiencia";
}

