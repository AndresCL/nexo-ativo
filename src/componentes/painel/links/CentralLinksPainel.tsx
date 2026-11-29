"use client";

import { GavetaAjudaPainel } from "@/componentes/ajuda/GavetaAjudaPainel";

import { useEffect, useMemo, useState } from "react";
import {
  Compass,
  Globe,
  Instagram,
  MessageCircle,
  QrCode,
  Search,
  Sparkles,
  Store,
  Users,
} from "lucide-react";
import type { ProfissionalEquipe } from "@/dominio/entidades/catalogoConteudo";
import type { DefinicaoMicrofluxo } from "@/dominio/microfluxos/tiposMicrofluxo";
import {
  CATALOGO_ORIGENS_LINK,
  construirLinkPublico,
  filtrarExperienciasComLinkPublico,
  type CanalOrigemLink,
  type TipoPontoEntradaLink,
} from "@/dominio/links/construtorLinksPublicos";
import { CartaoLinkPronto } from "./CartaoLinkPronto";

export interface PropriedadesCentralLinksPainel {
  readonly identificadorPublico: string;
  readonly profissionais: readonly ProfissionalEquipe[];
  readonly microfluxos: readonly DefinicaoMicrofluxo[];
  readonly origemInicial?: CanalOrigemLink;
  readonly destinoInicial?: TipoPontoEntradaLink;
}

const ICONES_ORIGEM: Readonly<Record<CanalOrigemLink, typeof Globe>> = {
  direto: Globe,
  instagram: Instagram,
  whatsapp: MessageCircle,
  google: Search,
  qrcode: QrCode,
};

export function CentralLinksPainel({
  identificadorPublico,
  profissionais,
  microfluxos,
  origemInicial = "direto",
  destinoInicial = "vitrine",
}: PropriedadesCentralLinksPainel) {
  const [origem, setOrigem] = useState<CanalOrigemLink>(origemInicial);
  const [abaDestino, setAbaDestino] = useState<TipoPontoEntradaLink>(destinoInicial);
  const [baseOrigem, setBaseOrigem] = useState("https://nexoativo.com.br");

  useEffect(() => {
    setBaseOrigem(window.location.origin);
  }, []);

  const experienciasValidas = useMemo(
    () => filtrarExperienciasComLinkPublico(microfluxos),
    [microfluxos],
  );

  const definicaoOrigemAtiva =
    CATALOGO_ORIGENS_LINK.find((item) => item.id === origem) ?? CATALOGO_ORIGENS_LINK[0]!;

  const linkVitrine = useMemo(
    () =>
      construirLinkPublico({
        baseOrigem,
        identificadorPublico,
        destino: { tipo: "vitrine" },
        origem,
      }),
    [baseOrigem, identificadorPublico, origem],
  );

  const linksProfissionais = useMemo(
    () =>
      profissionais.map((profissional) => ({
        profissional,
        link: construirLinkPublico({
          baseOrigem,
          identificadorPublico,
          destino: {
            tipo: "profissional",
            identificadorCartao: profissional.identificadorCartao,
            nomeProfissional: profissional.nomeCompleto,
          },
          origem,
        }),
      })),
    [baseOrigem, identificadorPublico, profissionais, origem],
  );

  const linksExperiencias = useMemo(
    () =>
      experienciasValidas.map((experiencia) => ({
        experiencia,
        link: construirLinkPublico({
          baseOrigem,
          identificadorPublico,
          destino: {
            tipo: "experiencia",
            experienciaId: experiencia.id,
            tituloExperiencia: experiencia.titulo,
          },
          origem,
        }),
      })),
    [baseOrigem, identificadorPublico, experienciasValidas, origem],
  );

  const abasDestino: readonly {
    readonly id: TipoPontoEntradaLink;
    readonly rotulo: string;
    readonly quantidade?: number;
    readonly icone: typeof Store;
  }[] = [
    { id: "vitrine", rotulo: "Vitrine", icone: Store },
    { id: "profissional", rotulo: "Equipe", quantidade: profissionais.length, icone: Users },
    {
      id: "experiencia",
      rotulo: "Experiências",
      quantidade: experienciasValidas.length,
      icone: Compass,
    },
  ];

  const exibirQrCode = origem === "qrcode";

  return (
    <div className="space-y-6">
      <header className="border-b border-marfim-200/80 pb-3 sm:pb-4">
        <div className="flex items-center gap-2">
          <h1 className="text-xl font-bold tracking-tight text-mineral-950 sm:text-2xl">Links</h1>
          <GavetaAjudaPainel varianteGatilho="titulo" />
        </div>
        <p className="mt-1 text-xs text-mineral-600">
          Copie links prontos e QR Codes com rastreamento integrado a Desempenho &amp; Conversão.
        </p>
      </header>

      {/* Seletor global de origem */}
      <section className="space-y-3 rounded-2xl border border-marfim-200/80 bg-white p-4 shadow-xs sm:p-5">
        <div>
          <span className="text-xs font-semibold tracking-wider uppercase text-mineral-500">
            Origem do tráfego
          </span>
          <div className="mt-2.5 flex flex-wrap gap-2">
            {CATALOGO_ORIGENS_LINK.map((item) => {
              const Icone = ICONES_ORIGEM[item.id];
              const selecionado = origem === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setOrigem(item.id)}
                  className={`inline-flex items-center gap-2 rounded-xl border px-3.5 py-2 text-xs font-medium transition-all ${
                    selecionado
                      ? "border-mineral-950 bg-mineral-950 text-white shadow-xs"
                      : "border-marfim-200 bg-marfim-50/50 text-mineral-700 hover:border-marfim-300 hover:bg-white hover:text-mineral-950"
                  }`}
                >
                  <Icone
                    className={`h-3.5 w-3.5 ${selecionado ? "text-white" : "text-mineral-500"}`}
                    aria-hidden="true"
                  />
                  <span>{item.rotulo}</span>
                </button>
              );
            })}
          </div>
        </div>

        <div className="flex items-start gap-2 rounded-xl border border-emerald-200/60 bg-emerald-50/40 px-3 py-2.5 text-xs text-emerald-900">
          <Sparkles className="mt-0.5 h-3.5 w-3.5 shrink-0 text-emerald-700" aria-hidden="true" />
          <p className="leading-relaxed text-emerald-900/90">
            <strong className="font-semibold text-emerald-950">
              {definicaoOrigemAtiva.rotulo}:
            </strong>{" "}
            {definicaoOrigemAtiva.dicaRastreamento}
          </p>
        </div>
      </section>

      {/* Abas de ponto de entrada */}
      <section className="space-y-4">
        <div
          role="tablist"
          aria-label="Pontos de entrada"
          className="inline-flex flex-wrap gap-1.5 rounded-xl border border-marfim-200/80 bg-white p-1 shadow-2xs"
        >
          {abasDestino.map((aba) => {
            const Icone = aba.icone;
            const ativa = abaDestino === aba.id;
            return (
              <button
                key={aba.id}
                role="tab"
                type="button"
                aria-selected={ativa}
                onClick={() => setAbaDestino(aba.id)}
                className={`inline-flex items-center gap-2 rounded-lg px-3.5 py-2 text-xs font-medium transition-colors ${
                  ativa
                    ? "bg-mineral-950 text-white shadow-2xs"
                    : "text-mineral-600 hover:bg-marfim-100/70 hover:text-mineral-950"
                }`}
              >
                <Icone
                  className={`h-3.5 w-3.5 ${ativa ? "text-white" : "text-mineral-500"}`}
                  aria-hidden="true"
                />
                <span>{aba.rotulo}</span>
                {aba.quantidade !== undefined ? (
                  <span
                    className={`rounded-full px-1.5 py-0.5 text-[10px] font-semibold ${
                      ativa ? "bg-white/20 text-white" : "bg-marfim-100 text-mineral-600"
                    }`}
                  >
                    {aba.quantidade}
                  </span>
                ) : null}
              </button>
            );
          })}
        </div>

        {/* Lista de links prontos */}
        {abaDestino === "vitrine" ? (
          <div className="space-y-3">
            <CartaoLinkPronto link={linkVitrine} exibirQrCode={exibirQrCode} />
          </div>
        ) : null}

        {abaDestino === "profissional" ? (
          linksProfissionais.length > 0 ? (
            <div className="space-y-3">
              {linksProfissionais.map(({ profissional, link }) => (
                <CartaoLinkPronto
                  key={profissional.id}
                  link={link}
                  subtitulo={profissional.cargoOuEspecialidade || undefined}
                  statusInativo={!profissional.ativo}
                  exibirQrCode={exibirQrCode}
                />
              ))}
            </div>
          ) : (
            <div className="rounded-2xl border border-dashed border-marfim-300 bg-white/70 p-8 text-center">
              <p className="text-sm font-medium text-mineral-700">
                Nenhum membro da equipe cadastrado ainda.
              </p>
              <p className="mt-1 text-xs text-mineral-500">
                Cadastre profissionais em Equipe e cartões para gerar links individuais.
              </p>
            </div>
          )
        ) : null}

        {abaDestino === "experiencia" ? (
          linksExperiencias.length > 0 ? (
            <div className="space-y-3">
              {linksExperiencias.map(({ experiencia, link }) => (
                <CartaoLinkPronto
                  key={experiencia.id}
                  link={link}
                  subtitulo={
                    experiencia.tipoAcao === "agenda"
                      ? "Agendamento interativo"
                      : "Experiência interativa"
                  }
                  exibirQrCode={exibirQrCode}
                />
              ))}
            </div>
          ) : (
            <div className="rounded-2xl border border-dashed border-marfim-300 bg-white/70 p-8 text-center">
              <p className="text-sm font-medium text-mineral-700">
                Nenhuma experiência ativa disponível para link direto.
              </p>
              <p className="mt-1 text-xs text-mineral-500">
                Ative um fluxo ou agendamento em Experiências interativas para gerar links aqui.
              </p>
            </div>
          )
        ) : null}
      </section>
    </div>
  );
}

