import type { Metadata } from "next";
import { headers } from "next/headers";
import { notFound, redirect } from "next/navigation";
import {
  obterUrlCapaMidiaItem,
  type ProdutoCatalogo,
  type ServicoOrganizacao,
} from "@/dominio/entidades/catalogoConteudo";
import {
  construirCaminhoExperiencia,
  obterIdentificadorPublicoExperiencia,
} from "@/dominio/microfluxos/conclusaoMicrofluxo";
import { ehIdentificadorPublicoValido } from "@/dominio/objetos-valor/identificadorPublico";
import { leitorPaginaPublicadaPadrao } from "@/infraestrutura/vitrine/leitorPaginaPublicadaFirestore";

export const dynamic = "force-dynamic";

const PADRAO_CRAWLER_SOCIAL =
  /whatsapp|facebookexternalhit|facebot|twitterbot|linkedinbot|telegrambot|slackbot|discordbot|instagram/i;

const TIPOS_ACAO_DEEPLINK = new Set([
  "microfluxo",
  "agenda",
  "secao_produtos",
  "secao_servicos",
]);

function buscarItemPorId(
  tipoAcao: string | undefined,
  itemId: string | undefined,
  produtos: readonly ProdutoCatalogo[],
  servicos: readonly ServicoOrganizacao[],
): ProdutoCatalogo | ServicoOrganizacao | null {
  if (!itemId) return null;
  if (tipoAcao === "secao_produtos") {
    return produtos.find((p) => p.id === itemId && p.ativo) ?? null;
  }
  if (tipoAcao === "secao_servicos") {
    return servicos.find((s) => s.id === itemId && s.ativo) ?? null;
  }
  return null;
}

export async function generateMetadata({
  params,
  searchParams,
}: {
  readonly params: Promise<{ identificadorOrganizacao: string; identificadorExperiencia: string }>;
  readonly searchParams?: Promise<Record<string, string | string[] | undefined>>;
}): Promise<Metadata> {
  const { identificadorOrganizacao, identificadorExperiencia } = await params;
  if (!ehIdentificadorPublicoValido(identificadorOrganizacao)) {
    return { title: "Experiência", robots: { index: false, follow: false } };
  }

  const pacote =
    await leitorPaginaPublicadaPadrao.buscarVitrineCompletaPorIdentificador(
      identificadorOrganizacao,
    );
  const fluxo = pacote?.acervo.microfluxos?.find(
    (m) =>
      obterIdentificadorPublicoExperiencia(m.id) === identificadorExperiencia &&
      m.ativo &&
      (!m.tipoAcao || TIPOS_ACAO_DEEPLINK.has(m.tipoAcao)) &&
      m.organizacaoId === pacote.pagina.organizacaoId,
  );
  if (!pacote || !fluxo) {
    return { title: "Experiência", robots: { index: false, follow: false } };
  }

  const parametros = (await searchParams) ?? {};
  const itemBruto = parametros.item;
  const itemId = Array.isArray(itemBruto) ? itemBruto[0] : itemBruto;
  const item = buscarItemPorId(
    fluxo.tipoAcao,
    itemId,
    pacote.acervo.produtos,
    pacote.acervo.servicos,
  );

  if (!item) {
    return {
      title: `${fluxo.titulo} · ${pacote.pagina.identidade.nomeExibicao}`,
      description: fluxo.descricaoCurta || pacote.pagina.identidade.nomeExibicao,
      robots: { index: false, follow: false },
    };
  }

  const fallbackImagem =
    "especificacoesCurtas" in item ? item.urlImagemPrincipal : item.urlImagemOpcional;
  const urlImagemOg =
    obterUrlCapaMidiaItem(item.imagens?.[0], fallbackImagem) ||
    pacote.pagina.identidade.urlLogotipoOpcional;
  const primeiraMidia = item.imagens?.[0];

  return {
    title: `${item.nome} · ${pacote.pagina.identidade.nomeExibicao}`,
    description: item.resumo?.slice(0, 160) || pacote.pagina.identidade.nomeExibicao,
    robots: { index: false, follow: false },
    openGraph: {
      title: item.nome,
      description: item.resumo?.slice(0, 160) || pacote.pagina.identidade.nomeExibicao,
      ...(urlImagemOg ? { images: [{ url: urlImagemOg }] } : {}),
      ...(primeiraMidia?.tipo === "video"
        ? { videos: [{ url: primeiraMidia.url, type: "video/mp4" }] }
        : {}),
    },
  };
}

export default async function PaginaExperienciaPublica({
  params,
  searchParams,
}: {
  readonly params: Promise<{ identificadorOrganizacao: string; identificadorExperiencia: string }>;
  readonly searchParams?: Promise<Record<string, string | string[] | undefined>>;
}) {
  const { identificadorOrganizacao, identificadorExperiencia } = await params;
  if (
    !ehIdentificadorPublicoValido(identificadorOrganizacao) ||
    !/^[a-zA-Z0-9_-]{1,200}$/.test(identificadorExperiencia)
  )
    notFound();
  const pacote =
    await leitorPaginaPublicadaPadrao.buscarVitrineCompletaPorIdentificador(
      identificadorOrganizacao,
    );
  const fluxo = pacote?.acervo.microfluxos?.find(
    (m) =>
      obterIdentificadorPublicoExperiencia(m.id) === identificadorExperiencia &&
      m.ativo &&
      (!m.tipoAcao || TIPOS_ACAO_DEEPLINK.has(m.tipoAcao)) &&
      m.organizacaoId === pacote.pagina.organizacaoId,
  );
  if (!pacote || !fluxo) notFound();

  const consulta = new URLSearchParams();
  for (const [chave, valor] of Object.entries((await searchParams) ?? {})) {
    for (const item of Array.isArray(valor) ? valor : valor === undefined ? [] : [valor]) {
      consulta.append(chave, item);
    }
  }

  const destinoFinal =
    fluxo.tipoAcao === "agenda"
      ? `/${identificadorOrganizacao}${consulta.size ? `?${consulta}` : ""}#agenda-${fluxo.id}`
      : (() => {
          const [caminho, hash] = construirCaminhoExperiencia(
            identificadorOrganizacao,
            fluxo.id,
          ).split("#");
          return `${caminho}${consulta.size ? `?${consulta}` : ""}#${hash}`;
        })();

  const userAgent = (await headers()).get("user-agent") ?? "";
  if (PADRAO_CRAWLER_SOCIAL.test(userAgent)) {
    return (
      <main className="flex min-h-dvh items-center justify-center p-6 text-center text-sm">
        <a href={destinoFinal}>{fluxo.titulo}</a>
      </main>
    );
  }

  redirect(destinoFinal);
}
