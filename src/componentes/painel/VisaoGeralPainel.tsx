"use client";

import { useState } from "react";
import { GavetaAjudaPainel } from "@/componentes/ajuda/GavetaAjudaPainel";
import { NOVIDADES_PAINEL, TagNovoPainel } from "@/componentes/painel/TagNovoPainel";

import Link from "next/link";
import {
  ArrowUpRight,
  BarChart3,
  Check,
  Compass,
  Copy,
  CreditCard,
  ExternalLink,
  Images,
  Inbox,
  Mail,
  Package,
  Palette,
  QrCode,
  Users,
  Wrench,
} from "lucide-react";
import { Botao } from "@/componentes/interface/Botao";
import { CATALOGO_PLANOS_FLUXO } from "@/dominio/assinaturas/tiposAssinaturaAsaas";
import type { ResumoDireitosPlano } from "@/dominio/entidades/autenticacaoEOrganizacao";
import {
  avaliarProntidaoPublicacaoPagina,
  type RascunhoConfiguracaoPagina,
} from "@/dominio/entidades/rascunhoConfiguracaoPagina";
import { AlertaConfiguracaoNotificacoes } from "./notificacoes/AlertaConfiguracaoNotificacoes";
import { CardOnboardingVitrine } from "./onboarding/CardOnboardingVitrine";

const ITENS_ACERVO = [
  {
    titulo: "Produtos",
    descricao: "Catálogo e preços",
    caminho: "/painel/produtos",
    icone: Package,
  },
  {
    titulo: "Serviços",
    descricao: "Ofertas e prazos",
    caminho: "/painel/servicos",
    icone: Wrench,
  },
  {
    titulo: "Portfólio",
    descricao: "Projetos realizados",
    caminho: "/painel/portfolio",
    icone: Images,
  },
  {
    titulo: "Equipe",
    descricao: "Cartões e perfis",
    caminho: "/painel/equipe",
    icone: Users,
  },
  {
    titulo: "Experiências",
    descricao: "Fluxos interativos",
    caminho: "/painel/experiencias",
    icone: Compass,
  },
  {
    titulo: "QR Codes",
    descricao: "Divulgação e links",
    caminho: "/painel/qr-codes",
    icone: QrCode,
  },
] as const;

export interface ResumoDesempenhoVisaoGeral {
  readonly diasConsiderados: number;
  readonly visualizacoes: number;
  readonly cliquesContato: number;
  readonly solicitacoes: number;
}

export interface PropriedadesVisaoGeralPainel {
  readonly algumCanalConfigurado?: boolean;
  readonly podeConfigurarNotificacoes?: boolean;
  readonly nomeOrganizacao: string;
  readonly identificadorPublico: string;
  readonly papel: string;
  readonly emailVerificado: boolean;
  readonly rascunho?: RascunhoConfiguracaoPagina;
  readonly resumoPlano?: ResumoDireitosPlano;
  readonly versaoPublicada: number | null;
  readonly podeEditarAparencia: boolean;
  readonly resumoDesempenho?: ResumoDesempenhoVisaoGeral;
}

export function VisaoGeralPainel({
  algumCanalConfigurado = false,
  podeConfigurarNotificacoes = false,
  nomeOrganizacao,
  identificadorPublico,
  papel: _papel,
  emailVerificado,
  rascunho,
  resumoPlano,
  versaoPublicada,
  podeEditarAparencia,
  resumoDesempenho,
}: PropriedadesVisaoGeralPainel) {
  const [linkCopiado, setLinkCopiado] = useState(false);

  const pendencias = rascunho
    ? avaliarProntidaoPublicacaoPagina(rascunho, { emailVerificado })
    : [];
  const pendenciasConteudo = pendencias.filter((p) => p.codigo !== "EMAIL_NAO_VERIFICADO");
  const publicada = versaoPublicada !== null;
  const urlLogotipo = rascunho?.identidade.urlLogotipoOpcional;
  const inicialOrganizacao = nomeOrganizacao.trim().charAt(0).toUpperCase() || "N";
  const nomePlano = resumoPlano
    ? (CATALOGO_PLANOS_FLUXO[resumoPlano.planoCodigo]?.nome ?? "Plano Inicial")
    : "Plano Inicial";

  async function copiarLinkVitrine() {
    try {
      const urlCompleta = `${window.location.origin}/${identificadorPublico}`;
      await navigator.clipboard.writeText(urlCompleta);
      setLinkCopiado(true);
      window.setTimeout(() => setLinkCopiado(false), 2000);
    } catch {
      // Silencioso caso o navegador bloqueie a área de transferência
    }
  }

  return (
    <div className="space-y-6">
      {/* Cabeçalho Sóbrio */}
      <header className="flex flex-wrap items-end justify-between gap-4 border-b border-marfim-200/80 pb-3 sm:pb-4">
        <div>
          <div className="flex items-center gap-2">
            <h1 className="text-xl font-bold tracking-tight text-mineral-950 sm:text-2xl">
              Visão geral
            </h1>
            <GavetaAjudaPainel varianteGatilho="titulo" />
          </div>
          <p className="mt-1 text-xs text-mineral-600">
            Painel de controle e presença digital de <span className="font-semibold text-mineral-900">{nomeOrganizacao}</span>.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {publicada && (
            <Botao
              variante="operacional_secundario"
              tamanho="compacto"
              className="rounded-xl border-marfim-300 bg-white text-mineral-800 hover:bg-marfim-100 shadow-2xs"
              comoFilho
            >
              <Link href={`/${identificadorPublico}`} target="_blank" rel="noopener noreferrer">
                <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Ver vitrine</span>
              </Link>
            </Botao>
          )}

          <Botao
            variante="operacional_primario"
            tamanho="compacto"
            className="rounded-xl bg-acento-primario text-white hover:bg-acento-primario-hover shadow-2xs"
            comoFilho
          >
            <Link href="/painel/aparencia">
              <Palette className="h-3.5 w-3.5" aria-hidden="true" />
              <span>{podeEditarAparencia ? "Editor de aparência" : "Ver aparência"}</span>
            </Link>
          </Botao>
        </div>
      </header>

      {/* Alerta minimalista se e-mail não verificado */}
      {!emailVerificado && (
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-amber-200/80 bg-amber-50/60 p-4 text-xs text-amber-900">
          <div className="flex items-center gap-2.5">
            <Mail className="h-4 w-4 shrink-0 text-amber-700" />
            <p>
              Confirme seu e-mail para habilitar a publicação pública da sua vitrine oficial.
            </p>
          </div>
          <Link
            href="/verificar-email"
            className="font-semibold underline hover:text-amber-950"
          >
            Confirmar e-mail →
          </Link>
        </div>
      )}

      {podeConfigurarNotificacoes && <AlertaConfiguracaoNotificacoes configurado={algumCanalConfigurado} />}

      {/* Guia de Lançamento (quando em rascunho) */}
      <CardOnboardingVitrine
        notificacoesConfiguradas={algumCanalConfigurado}
        rascunho={rascunho}
        emailVerificado={emailVerificado}
        identificadorPublico={identificadorPublico}
        publicada={publicada}
      />

      {/* Grade Bento Box Principal */}
      <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">
        {/* Bento 1: Cartão Hero da Vitrine (Resumo executivo escuro span-2) */}
        <div className="relative flex flex-col justify-between overflow-hidden rounded-2xl border border-mineral-800 bg-mineral-950 p-5 text-white shadow-sm md:col-span-2">
          <div
            aria-hidden="true"
            className="pointer-events-none absolute -right-12 -top-12 h-44 w-44 rounded-full bg-acento-primario/20 blur-3xl"
          />

          <div className="relative flex items-center gap-3">
            {urlLogotipo ? (
              <img
                src={urlLogotipo}
                alt={`Logo de ${nomeOrganizacao}`}
                className="h-6 w-auto max-w-20 shrink-0 object-contain"
              />
            ) : (
              <span
                className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-mineral-700/80 bg-mineral-900 text-sm font-bold text-mineral-200"
                aria-hidden="true"
              >
                {inicialOrganizacao}
              </span>
            )}
            <h2 className="truncate text-base font-bold text-white sm:text-lg">
              {nomeOrganizacao}
            </h2>
          </div>

          <div className="relative my-5 flex flex-wrap items-center justify-between gap-3">
            <a
              href={`/${identificadorPublico}`}
              target="_blank"
              rel="noopener noreferrer"
              className="group inline-flex max-w-full items-center gap-1.5 font-mono text-base font-semibold text-white underline-offset-4 hover:underline sm:text-lg"
            >
              <span className="truncate">/{identificadorPublico}</span>
              <ArrowUpRight
                className="h-4 w-4 shrink-0 text-mineral-300 transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5 group-hover:text-white"
                aria-hidden="true"
              />
            </a>

            <button
              type="button"
              onClick={copiarLinkVitrine}
              className="inline-flex h-8 items-center gap-1.5 rounded-lg border border-mineral-700 bg-mineral-900 px-3 text-xs font-medium text-mineral-200 transition-colors hover:border-mineral-500 hover:bg-mineral-800 hover:text-white cursor-pointer"
            >
              {linkCopiado ? (
                <>
                  <Check className="h-3.5 w-3.5 text-emerald-400" aria-hidden="true" />
                  <span className="text-emerald-300">Copiado</span>
                </>
              ) : (
                <>
                  <Copy className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>Copiar link</span>
                </>
              )}
            </button>
          </div>

          {resumoDesempenho && (
            <div className="relative grid grid-cols-3 gap-3 border-t border-mineral-800/80 pt-4">
              <div>
                <p className="text-[11px] text-mineral-300">Visualizações</p>
                <p className="mt-0.5 text-lg font-bold tracking-tight text-white sm:text-xl">
                  {resumoDesempenho.visualizacoes.toLocaleString("pt-BR")}
                </p>
              </div>
              <div>
                <p className="text-[11px] text-mineral-300">Cliques</p>
                <p className="mt-0.5 text-lg font-bold tracking-tight text-white sm:text-xl">
                  {resumoDesempenho.cliquesContato.toLocaleString("pt-BR")}
                </p>
              </div>
              <div>
                <p className="text-[11px] text-mineral-300">Solicitações</p>
                <p className="mt-0.5 text-lg font-bold tracking-tight text-white sm:text-xl">
                  {resumoDesempenho.solicitacoes.toLocaleString("pt-BR")}
                </p>
              </div>
            </div>
          )}

          <div className="relative mt-4 flex flex-wrap items-center justify-between gap-2 border-t border-mineral-800/80 pt-3 text-xs text-mineral-300">
            {pendenciasConteudo.length > 0 ? (
              <Link
                href="/painel/aparencia"
                className="font-medium text-amber-300 hover:underline"
              >
                {pendenciasConteudo.length} item(ns) pendente(s) para publicar →
              </Link>
            ) : (
              <span>
                Últimos {resumoDesempenho?.diasConsiderados ?? 30} dias
              </span>
            )}
            <Link
              href="/painel/desempenho"
              className="inline-flex items-center gap-1 font-medium text-white hover:underline"
            >
              <span>Ver desempenho</span>
              <ArrowUpRight className="h-3.5 w-3.5 text-mineral-300" aria-hidden="true" />
            </Link>
          </div>
        </div>

        {/* Bento 2: Plano & Capacidade (Superfície suave diferenciada) */}
        <div className="flex flex-col justify-between rounded-2xl border border-marfim-200 bg-marfim-50/80 p-5 shadow-2xs transition-all hover:border-marfim-300">
          <div>
            <div className="flex items-center justify-between">
              <span className="text-[11px] font-semibold uppercase tracking-wider text-mineral-500">
                Assinatura
              </span>
              <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-acento-primario-suave text-acento-primario">
                <CreditCard className="h-4 w-4" />
              </span>
            </div>

            <p className="mt-2 text-base font-bold text-mineral-950 sm:text-lg">
              {nomePlano}
            </p>

            <div className="mt-4 space-y-2 text-xs text-mineral-600">
              <div className="flex justify-between border-b border-marfim-200/70 pb-1.5">
                <span>Membros da equipe</span>
                <strong className="text-mineral-900">Até {resumoPlano?.limiteProfissionaisAtivos ?? 1}</strong>
              </div>
              <div className="flex justify-between border-b border-marfim-200/70 pb-1.5">
                <span>Disponibilidade</span>
                <strong className="text-mineral-900">{resumoPlano?.permitePublicacaoPublica ? "Publicação Ativa" : "Rascunho"}</strong>
              </div>
            </div>
          </div>

          <div className="mt-5 border-t border-marfim-200/70 pt-3">
            <Link
              href="/painel/assinatura"
              className="group inline-flex items-center gap-1 text-xs font-semibold text-acento-primario hover:text-acento-primario-hover"
            >
              <span>Gerenciar plano e limites</span>
              <ArrowUpRight className="h-3 w-3 transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5" />
            </Link>
          </div>
        </div>

        {/* Bento 3: Central Comercial (Acento Índigo) */}
        <Link
          href="/painel/solicitacoes"
          className="group flex flex-col justify-between rounded-2xl border border-marfim-200/90 bg-white p-5 shadow-2xs transition-all hover:border-acento-primario-borda hover:shadow-xs"
        >
          <div>
            <div className="flex items-center justify-between">
              <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-acento-primario-suave text-acento-primario">
                <Inbox className="h-4 w-4" />
              </span>
              <ArrowUpRight className="h-4 w-4 text-mineral-400 transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5 group-hover:text-acento-primario" />
            </div>

            <h3 className="mt-3 text-sm font-bold text-mineral-950">
              Central comercial
            </h3>
            <p className="mt-1 text-xs leading-relaxed text-mineral-500">
              Acompanhe contatos e gerencie suas oportunidades no funil Kanban.
            </p>
          </div>

          <span className="mt-4 text-xs font-semibold text-acento-primario group-hover:underline">
            Acessar solicitações →
          </span>
        </Link>

        {/* Bento 4: Desempenho & Métricas (Acento Esmeralda) */}
        <Link
          href="/painel/desempenho"
          className="group flex flex-col justify-between rounded-2xl border border-marfim-200/90 bg-white p-5 shadow-2xs transition-all hover:border-acento-esmeralda-borda hover:shadow-xs"
        >
          <div>
            <div className="flex items-center justify-between">
              <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-acento-esmeralda-suave text-acento-esmeralda">
                <BarChart3 className="h-4 w-4" />
              </span>
              <ArrowUpRight className="h-4 w-4 text-mineral-400 transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5 group-hover:text-acento-esmeralda" />
            </div>

            <h3 className="mt-3 text-sm font-bold text-mineral-950">
              Métricas & Desempenho
            </h3>
            <p className="mt-1 text-xs leading-relaxed text-mineral-500">
              Consulte visualizações, taxas de conversão e origem dos acessos da vitrine.
            </p>
          </div>

          <span className="mt-4 text-xs font-semibold text-acento-esmeralda group-hover:underline">
            Ver métricas →
          </span>
        </Link>

        {/* Bento 5: Links & QR Codes (Acento Violeta) */}
        <Link
          href="/painel/links"
          className="group flex flex-col justify-between rounded-2xl border border-marfim-200/90 bg-white p-5 shadow-2xs transition-all hover:border-acento-violeta-borda hover:shadow-xs"
        >
          <div>
            <div className="flex items-center justify-between">
              <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-acento-violeta-suave text-acento-violeta">
                <QrCode className="h-4 w-4" />
              </span>
              <div className="flex items-center gap-2">
                {NOVIDADES_PAINEL.links ? <TagNovoPainel /> : null}
                <ArrowUpRight className="h-4 w-4 text-mineral-400 transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5 group-hover:text-acento-violeta" />
              </div>
            </div>

            <h3 className="mt-3 text-sm font-bold text-mineral-950">
              Links & QR Codes
            </h3>
            <p className="mt-1 text-xs leading-relaxed text-mineral-500">
              Copie links prontos para Instagram, WhatsApp e QR Codes com rastreamento integrado.
            </p>
          </div>

          <span className="mt-4 text-xs font-semibold text-acento-violeta group-hover:underline">
            Abrir central de links →
          </span>
        </Link>
      </div>

      {/* Bento Acervo & Catálogo (Mosaico de Ações Rápidas — Nível 3 mais leve) */}
      <section aria-labelledby="titulo-acervo-bento" className="space-y-3">
        <div className="flex items-center justify-between">
          <h2 id="titulo-acervo-bento" className="text-xs font-semibold uppercase tracking-wider text-mineral-500">
            Catálogo & Conteúdo da Vitrine
          </h2>
          <span className="text-[11px] text-mineral-400">Atalhos diretos</span>
        </div>

        <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-6">
          {ITENS_ACERVO.map((item) => {
            const Icone = item.icone;
            return (
              <Link
                key={item.caminho}
                href={item.caminho}
                className="group flex flex-col justify-between rounded-xl border border-marfim-200/80 bg-marfim-50/50 p-3.5 transition-all hover:border-acento-primario-borda hover:bg-white hover:shadow-2xs"
              >
                <div className="flex items-center justify-between">
                  <span className="flex h-7 w-7 items-center justify-center rounded-lg border border-marfim-200/70 bg-white text-mineral-700 transition-colors group-hover:border-acento-primario-borda group-hover:bg-acento-primario-suave group-hover:text-acento-primario">
                    <Icone className="h-3.5 w-3.5" />
                  </span>
                  <ArrowUpRight className="h-3 w-3 text-acento-primario opacity-0 transition-all group-hover:translate-x-0.5 group-hover:-translate-y-0.5 group-hover:opacity-100" />
                </div>
                <div className="mt-3">
                  <h3 className="text-xs font-semibold text-mineral-950">{item.titulo}</h3>
                  <p className="mt-0.5 text-[10px] text-mineral-500">{item.descricao}</p>
                </div>
              </Link>
            );
          })}
        </div>
      </section>

      {/* Destaque discreto: Central de Ajuda (Faixa de suporte) */}
      <Link
        href="/ajuda"
        target="_blank"
        rel="noopener noreferrer"
        className="group flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-dashed border-marfim-300 bg-marfim-100/40 px-5 py-4 transition-all hover:border-acento-primario-borda hover:bg-acento-primario-suave/30"
      >
        <div className="min-w-0 space-y-0.5">
          <div className="flex items-center gap-2">
            <h3 className="text-sm font-bold text-mineral-950">
              Central de Ajuda passo a passo
            </h3>
            {NOVIDADES_PAINEL.ajuda ? <TagNovoPainel /> : null}
          </div>
          <p className="text-xs text-mineral-500">
            Guias simples para configurar cada tela — você também pode clicar no ícone ? ao lado de qualquer título.
          </p>
        </div>
        <span className="inline-flex items-center gap-1 text-xs font-semibold text-acento-primario group-hover:underline">
          <span>Ver tutoriais</span>
          <ArrowUpRight className="h-3.5 w-3.5" aria-hidden="true" />
        </span>
      </Link>
    </div>
  );
}

