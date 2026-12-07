import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft, ArrowRight, CheckCircle2, Clock } from "lucide-react";
import {
  LinkCtaBlog,
  LinkRelacionadoBlog,
  RastreadorVisualizacaoArtigoBlog,
} from "@/componentes/blog/RastreadorArtigoBlog";
import { BotaoCopiarExemploMensagem } from "@/componentes/blog/BotaoCopiarExemploMensagem";
import { Botao } from "@/componentes/interface/Botao";
import { LogoNexoAtivo } from "@/componentes/interface/LogoNexoAtivo";
import {
  formatarDataEditorialPtBr,
  resolverArtigosRelacionados,
  serializarJsonLdArtigoSeguro,
} from "@/dominio/conteudo/artigosEditoriais";
import {
  buscarArtigoEditorialPorSlug,
  listarArtigosEditoriais,
} from "@/infraestrutura/conteudo/catalogoArtigos";
import { lerConfiguracaoAmbientePublico } from "@/validacoes/ambiente";

interface PropriedadesPaginaArtigo {
  readonly params: Promise<{
    slug: string;
  }>;
}

export function generateStaticParams() {
  return listarArtigosEditoriais().map((artigo) => ({
    slug: artigo.slug,
  }));
}

export async function generateMetadata({ params }: PropriedadesPaginaArtigo): Promise<Metadata> {
  const { slug } = await params;
  const artigo = buscarArtigoEditorialPorSlug(slug);

  if (!artigo) {
    return {
      title: "Guia não encontrado",
      robots: { index: false, follow: false },
    };
  }

  const tituloSeo = artigo.tituloSeo ?? artigo.titulo;

  return {
    title: tituloSeo,
    description: artigo.descricaoSeo,
    alternates: {
      canonical: `/blog/${artigo.slug}`,
    },
    openGraph: {
      type: "article",
      locale: "pt_BR",
      url: `/blog/${artigo.slug}`,
      siteName: "Nexo Ativo",
      title: tituloSeo,
      description: artigo.descricaoSeo,
      publishedTime: artigo.publicadoEmIso,
      modifiedTime: artigo.atualizadoEmIso,
      ...(artigo.imagemCapa
        ? {
            images: [
              {
                url: artigo.imagemCapa.url,
                alt: artigo.imagemCapa.alt,
              },
            ],
          }
        : {}),
    },
    twitter: {
      card: artigo.imagemCapa ? "summary_large_image" : "summary",
      title: tituloSeo,
      description: artigo.descricaoSeo,
      ...(artigo.imagemCapa ? { images: [artigo.imagemCapa.url] } : {}),
    },
  };
}

export default async function PaginaArtigoEditorial({ params }: PropriedadesPaginaArtigo) {
  const { slug } = await params;
  const artigo = buscarArtigoEditorialPorSlug(slug);

  if (!artigo) {
    notFound();
  }

  const todosArtigos = listarArtigosEditoriais();
  const relacionados = resolverArtigosRelacionados(artigo, todosArtigos, 3);
  const { urlBasePublica } = lerConfiguracaoAmbientePublico();
  const jsonLdSeguro = serializarJsonLdArtigoSeguro(artigo, urlBasePublica);

  return (
    <div className="flex min-h-dvh flex-col bg-marfim-50 text-mineral-950">
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: jsonLdSeguro }} />
      <RastreadorVisualizacaoArtigoBlog slug={artigo.slug} cluster={artigo.cluster} />

      <header className="sticky top-0 z-40 border-b border-neutral-200/80 bg-white/90 backdrop-blur-md">
        <div className="mx-auto flex max-w-4xl items-center justify-between gap-4 px-5 py-3.5 sm:px-8">
          <Link
            href="/"
            className="text-mineral-950 transition-opacity hover:opacity-80"
            aria-label="Nexo Ativo — Página inicial"
          >
            <LogoNexoAtivo tamanho="padrao" />
          </Link>

          <div className="flex items-center gap-3">
            <Link
              href="/blog"
              className="text-xs font-medium text-neutral-600 transition-colors hover:text-mineral-950 sm:text-sm"
            >
              Todos os guias
            </Link>
            <Botao
              variante="operacional_primario"
              tamanho="compacto"
              className="bg-mineral-950 text-white hover:bg-mineral-800"
              comoFilho
            >
              <LinkCtaBlog
                href="/criar-conta"
                slug={artigo.slug}
                cluster={artigo.cluster}
                posicao="cabecalho"
                tipo="primario"
              >
                Começar grátis
                <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
              </LinkCtaBlog>
            </Botao>
          </div>
        </div>
      </header>

      <main className="mx-auto w-full max-w-4xl flex-1 px-5 py-10 sm:px-8 sm:py-14">
        <nav
          aria-label="Trilha de navegação"
          className="mb-6 flex flex-wrap items-center gap-2 text-xs text-neutral-500"
        >
          <Link href="/" className="transition-colors hover:text-mineral-950">
            Início
          </Link>
          <span aria-hidden="true">/</span>
          <Link href="/blog" className="transition-colors hover:text-mineral-950">
            Guias
          </Link>
          <span aria-hidden="true">/</span>
          <span className="font-medium text-mineral-800">{artigo.rotuloCluster}</span>
        </nav>

        <article className="overflow-hidden rounded-3xl border border-neutral-200/80 bg-white shadow-xs">
          {artigo.imagemCapa ? (
            <div className="relative aspect-[3/2] w-full bg-marfim-100 sm:aspect-[16/9]">
              <Image
                src={artigo.imagemCapa.url}
                alt={artigo.imagemCapa.alt}
                fill
                priority
                sizes="(max-width: 896px) 100vw, 896px"
                className="object-cover"
              />
            </div>
          ) : null}

          <div className="space-y-8 p-6 sm:p-10">
            <header className="border-b border-neutral-200/80 pb-6">
              <div className="flex flex-wrap items-center gap-2.5 text-xs text-neutral-500">
                <span className="rounded-full bg-marfim-100 px-3 py-1 font-semibold text-mineral-800">
                  {artigo.rotuloCluster}
                </span>
                <span className="inline-flex items-center gap-1">
                  <Clock className="h-3.5 w-3.5" aria-hidden="true" />
                  {artigo.tempoLeituraMinutos} min de leitura
                </span>
                <span aria-hidden="true">·</span>
                <span>
                  Atualizado em{" "}
                  <time dateTime={artigo.atualizadoEmIso}>
                    {formatarDataEditorialPtBr(artigo.atualizadoEmIso)}
                  </time>
                </span>
              </div>

              <h1 className="mt-4 text-3xl leading-[1.12] font-bold tracking-tight text-mineral-950 sm:text-4xl">
                {artigo.titulo}
              </h1>
              <p className="mt-3 text-base leading-relaxed text-neutral-600">
                {artigo.descricaoSeo}
              </p>
            </header>

            <div className="space-y-4 text-base leading-relaxed text-mineral-800">
              {artigo.introducao.map((paragrafo, indice) => (
                <p key={indice}>{paragrafo}</p>
              ))}
            </div>

            <div className="space-y-8">
              {artigo.secoes.map((secao) => (
                <section key={secao.subtitulo} className="space-y-3">
                  <h2 className="text-xl font-bold tracking-tight text-mineral-950 sm:text-2xl">
                    {secao.subtitulo}
                  </h2>
                  {secao.paragrafos.map((paragrafo, indice) => (
                    <p key={indice} className="text-base leading-relaxed text-mineral-800">
                      {paragrafo}
                    </p>
                  ))}
                  {secao.pontosChave && secao.pontosChave.length > 0 ? (
                    <ul className="mt-3 space-y-2.5 rounded-2xl bg-marfim-100/70 p-4 sm:p-5">
                      {secao.pontosChave.map((ponto) => (
                        <li
                          key={ponto}
                          className="flex items-start gap-2.5 text-sm leading-relaxed text-mineral-800"
                        >
                          <CheckCircle2
                            className="mt-0.5 h-4 w-4 shrink-0 text-mineral-700"
                            aria-hidden="true"
                          />
                          <span>{ponto}</span>
                        </li>
                      ))}
                    </ul>
                  ) : null}
                  {secao.listaNumerada && secao.listaNumerada.length > 0 ? (
                    <ol className="mt-3 list-decimal space-y-2 rounded-2xl bg-marfim-100/70 py-4 pr-5 pl-9 text-sm leading-relaxed text-mineral-800">
                      {secao.listaNumerada.map((item) => (
                        <li key={item}>{item}</li>
                      ))}
                    </ol>
                  ) : null}
                  {secao.exemplosMensagem && secao.exemplosMensagem.length > 0 ? (
                    <div className="mt-4 space-y-4">
                      {secao.exemplosMensagem.map((exemplo) => (
                        <article
                          key={exemplo.id}
                          className="rounded-2xl border border-neutral-200/80 bg-white p-4 sm:p-5"
                        >
                          <div className="flex items-start justify-between gap-3">
                            <h3 className="text-sm font-semibold text-mineral-950 sm:text-base">
                              {exemplo.titulo}
                            </h3>
                            <BotaoCopiarExemploMensagem
                              slugArtigo={artigo.slug}
                              idExemplo={exemplo.id}
                              categoriaExemplo={exemplo.categoria}
                              tituloExemplo={exemplo.titulo}
                              mensagem={exemplo.mensagem}
                            />
                          </div>
                          <blockquote className="mt-3 rounded-xl border-l-2 border-mineral-900 bg-marfim-50 px-4 py-3 text-sm leading-relaxed text-mineral-950 sm:text-base">
                            {exemplo.mensagem}
                          </blockquote>
                          {exemplo.quandoUtilizar ? (
                            <p className="mt-3 text-sm leading-relaxed text-neutral-600">
                              <strong className="font-medium text-mineral-900">
                                Quando utilizar:{" "}
                              </strong>
                              {exemplo.quandoUtilizar}
                            </p>
                          ) : null}
                          {exemplo.notaIlustrativa ? (
                            <p className="mt-1.5 text-xs text-neutral-500">
                              {exemplo.notaIlustrativa}
                            </p>
                          ) : null}
                        </article>
                      ))}
                    </div>
                  ) : null}
                  {secao.tabela ? (
                    <div className="mt-4 overflow-x-auto rounded-2xl border border-neutral-200/80">
                      <table className="w-full min-w-[480px] border-collapse text-left text-sm">
                        <thead className="bg-marfim-100/80 text-xs font-semibold tracking-wide text-mineral-900 uppercase">
                          <tr>
                            {secao.tabela.cabecalhos.map((cabecalho) => (
                              <th
                                key={cabecalho}
                                scope="col"
                                className="border-b border-neutral-200/80 px-4 py-3"
                              >
                                {cabecalho}
                              </th>
                            ))}
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-neutral-200/70 bg-white text-mineral-800">
                          {secao.tabela.linhas.map((linha, indiceLinha) => (
                            <tr key={indiceLinha}>
                              {linha.map((celula, indiceCelula) => (
                                <td
                                  key={indiceCelula}
                                  className={
                                    indiceCelula === 0
                                      ? "px-4 py-3 font-medium text-mineral-950"
                                      : "px-4 py-3"
                                  }
                                >
                                  {celula}
                                </td>
                              ))}
                            </tr>
                          ))}
                        </tbody>
                      </table>
                      {secao.tabela.nota ? (
                        <p className="border-t border-neutral-200/70 bg-marfim-50 px-4 py-2.5 text-xs text-neutral-500">
                          {secao.tabela.nota}
                        </p>
                      ) : null}
                    </div>
                  ) : null}
                  {secao.funilVisual ? (
                    <figure className="mt-4 rounded-2xl border border-neutral-200/80 bg-marfim-50 p-5 sm:p-6">
                      <div className="mb-4">
                        <h3 className="text-base font-bold tracking-tight text-mineral-950">
                          {secao.funilVisual.titulo}
                        </h3>
                        {secao.funilVisual.subtitulo ? (
                          <p className="mt-1 text-xs text-neutral-600">
                            {secao.funilVisual.subtitulo}
                          </p>
                        ) : null}
                      </div>
                      <ol className="space-y-3">
                        {secao.funilVisual.etapas.map((etapa, indiceEtapa) => {
                          const baseFunil = secao.funilVisual?.etapas[0]?.quantidade || 1;
                          const larguraPercentual = Math.max(
                            8,
                            Math.round((etapa.quantidade / baseFunil) * 100),
                          );
                          return (
                            <li
                              key={etapa.rotulo}
                              className="rounded-xl border border-neutral-200/80 bg-white p-3.5"
                            >
                              <div className="flex flex-wrap items-baseline justify-between gap-2">
                                <span className="text-sm font-semibold text-mineral-950">
                                  {indiceEtapa + 1}. {etapa.rotulo}
                                </span>
                                <span className="text-sm font-bold text-mineral-950">
                                  {etapa.quantidade.toLocaleString("pt-BR")}
                                </span>
                              </div>
                              <div className="mt-2 h-2 w-full overflow-hidden rounded-full bg-neutral-100">
                                <div
                                  className="h-full rounded-full bg-mineral-950"
                                  style={{ width: `${larguraPercentual}%` }}
                                />
                              </div>
                              <div className="mt-1.5 flex flex-wrap items-center justify-between gap-2 text-xs text-neutral-600">
                                <span className="font-medium text-mineral-800">
                                  {etapa.percentualReferencia}
                                </span>
                                {etapa.descricao ? <span>{etapa.descricao}</span> : null}
                              </div>
                            </li>
                          );
                        })}
                      </ol>
                      <figcaption className="mt-4 text-xs text-neutral-500">
                        {secao.funilVisual.notaHipotetica}
                      </figcaption>
                    </figure>
                  ) : null}
                  {secao.paragrafosApos?.map((paragrafo, indice) => (
                    <p key={`apos-${indice}`} className="text-base leading-relaxed text-mineral-800">
                      {paragrafo}
                    </p>
                  ))}
                  {secao.linkContextual ? (
                    <p className="pt-1 text-sm leading-relaxed text-neutral-600">
                      {secao.linkContextual.textoAntes ?? ""}
                      <LinkRelacionadoBlog
                        href={`/blog/${secao.linkContextual.slugDestino}`}
                        slugOrigem={artigo.slug}
                        clusterOrigem={artigo.cluster}
                        posicao="contextual"
                        className="font-semibold text-mineral-950 underline decoration-neutral-400 underline-offset-4 transition-colors hover:decoration-mineral-950"
                      >
                        {secao.linkContextual.rotulo}
                      </LinkRelacionadoBlog>
                      {secao.linkContextual.textoDepois ?? ""}
                    </p>
                  ) : null}
                </section>
              ))}
            </div>

            <section className="border-t border-neutral-200/80 pt-6">
              <h2 className="text-lg font-bold tracking-tight text-mineral-950">Em resumo</h2>
              <p className="mt-2 text-base leading-relaxed text-neutral-700">{artigo.conclusao}</p>
            </section>

            <aside className="rounded-2xl bg-mineral-950 p-6 text-white sm:p-8">
              <h2 className="text-xl font-bold tracking-tight sm:text-2xl">{artigo.ctaTitulo}</h2>
              <p className="mt-2 max-w-2xl text-sm leading-relaxed text-marfim-200">
                {artigo.ctaDescricao}
              </p>
              <div className="mt-5 flex flex-wrap items-center gap-3">
                <Botao
                  variante="operacional_primario"
                  tamanho="padrao"
                  className="bg-white text-mineral-950 hover:bg-marfim-100"
                  comoFilho
                >
                  <LinkCtaBlog
                    href={artigo.ctaHref}
                    slug={artigo.slug}
                    cluster={artigo.cluster}
                    posicao="rodape_artigo"
                    tipo="primario"
                  >
                    {artigo.ctaRotulo}
                    <ArrowRight className="h-4 w-4" aria-hidden="true" />
                  </LinkCtaBlog>
                </Botao>
                {artigo.ctaSecundarioHref && artigo.ctaSecundarioRotulo ? (
                  <LinkCtaBlog
                    href={artigo.ctaSecundarioHref}
                    slug={artigo.slug}
                    cluster={artigo.cluster}
                    posicao="rodape_artigo"
                    tipo="secundario"
                    className="text-xs font-medium text-marfim-200 underline-offset-4 hover:text-white hover:underline"
                  >
                    {artigo.ctaSecundarioRotulo}
                  </LinkCtaBlog>
                ) : (
                  <LinkCtaBlog
                    href="/#microfluxos"
                    slug={artigo.slug}
                    cluster={artigo.cluster}
                    posicao="rodape_artigo"
                    tipo="secundario"
                    className="text-xs font-medium text-marfim-200 underline-offset-4 hover:text-white hover:underline"
                  >
                    Conhecer experiências e microfluxos
                  </LinkCtaBlog>
                )}
              </div>
            </aside>
          </div>
        </article>

        {relacionados.length > 0 ? (
          <section aria-labelledby="titulo-relacionados" className="mt-14">
            <div className="flex items-center justify-between gap-4">
              <h2
                id="titulo-relacionados"
                className="text-2xl font-bold tracking-tight text-mineral-950"
              >
                Continue lendo
              </h2>
              <Link
                href="/blog"
                className="inline-flex items-center gap-1 text-xs font-semibold text-neutral-600 hover:text-mineral-950"
              >
                <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
                Ver todos os guias
              </Link>
            </div>

            <div className="mt-5 grid gap-5 md:grid-cols-3">
              {relacionados.map((relacionado) => (
                <LinkRelacionadoBlog
                  key={relacionado.slug}
                  href={`/blog/${relacionado.slug}`}
                  slugOrigem={artigo.slug}
                  clusterOrigem={artigo.cluster}
                  posicao="continue_lendo"
                  className="group flex h-full flex-col overflow-hidden rounded-2xl border border-neutral-200/80 bg-white shadow-2xs transition-all duration-200 hover:-translate-y-0.5 hover:border-neutral-300 hover:shadow-md"
                >
                  <div className="relative aspect-[3/2] w-full overflow-hidden bg-marfim-100">
                    {relacionado.imagemCapa ? (
                      <Image
                        src={relacionado.imagemCapa.url}
                        alt={relacionado.imagemCapa.alt}
                        fill
                        sizes="(max-width: 768px) 100vw, 33vw"
                        className="object-cover transition-transform duration-500 group-hover:scale-[1.03]"
                      />
                    ) : (
                      <div className="flex h-full w-full flex-col justify-between bg-mineral-950 p-4 text-white">
                        <span className="text-[10px] font-semibold tracking-widest text-marfim-200 uppercase">
                          {relacionado.rotuloCluster}
                        </span>
                        <div className="space-y-1.5">
                          <div className="h-1.5 w-full rounded-full bg-white/90" />
                          <div className="h-1.5 w-3/4 rounded-full bg-white/60" />
                          <div className="h-1.5 w-2/5 rounded-full bg-white/35" />
                        </div>
                        <span className="text-[11px] font-medium text-marfim-200">
                          Guia analítico
                        </span>
                      </div>
                    )}
                  </div>
                  <div className="flex flex-1 flex-col justify-between p-5">
                    <div>
                      <span className="text-[11px] font-semibold tracking-wide text-neutral-500">
                        {relacionado.rotuloCluster}
                      </span>
                      <h3 className="mt-1.5 text-base leading-snug font-bold tracking-tight text-mineral-950 group-hover:text-mineral-700">
                        {relacionado.titulo}
                      </h3>
                      <p className="mt-2 text-xs leading-relaxed text-neutral-600">
                        {relacionado.resumoCard}
                      </p>
                    </div>
                    <span className="mt-4 inline-flex items-center gap-1 text-xs font-semibold text-mineral-950">
                      Ler guia
                      <ArrowRight
                        className="h-3.5 w-3.5 transition-transform group-hover:translate-x-0.5"
                        aria-hidden="true"
                      />
                    </span>
                  </div>
                </LinkRelacionadoBlog>
              ))}
            </div>
          </section>
        ) : null}
      </main>

      <footer className="border-t border-neutral-200 bg-white py-8">
        <div className="mx-auto flex max-w-4xl flex-wrap items-center justify-between gap-4 px-5 text-xs text-neutral-500 sm:px-8">
          <LogoNexoAtivo tamanho="compacto" className="text-mineral-950" />
          <nav aria-label="Links institucionais" className="flex flex-wrap items-center gap-5">
            <Link href="/" className="font-medium text-neutral-600 hover:text-mineral-950">
              Página inicial
            </Link>
            <Link href="/blog" className="font-medium text-neutral-600 hover:text-mineral-950">
              Guias
            </Link>
            <Link
              href="/privacidade"
              className="font-medium text-neutral-600 hover:text-mineral-950"
            >
              Privacidade
            </Link>
            <Link href="/termos" className="font-medium text-neutral-600 hover:text-mineral-950">
              Termos de Uso
            </Link>
          </nav>
        </div>
      </footer>
    </div>
  );
}
