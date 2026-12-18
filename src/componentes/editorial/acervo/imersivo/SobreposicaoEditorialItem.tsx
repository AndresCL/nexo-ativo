"use client";

import type { ReactNode } from "react";
import { Check, ChevronDown, Heart, Send } from "lucide-react";
import { motion } from "motion/react";
import { obterRotuloDisponibilidade } from "@/dominio/editorial/disponibilidadeCatalogo";
import {
  formatarApresentacaoPrecoItem,
  type ProdutoCatalogo,
  type ServicoOrganizacao,
} from "@/dominio/entidades/catalogoConteudo";
import type {
  ConfiguracaoCtaAcervo,
  ConteudoPaginaPublicada,
} from "@/dominio/entidades/paginaPublicada";
import { combinarClasses } from "@/utilitarios/combinarClasses";
import { BotaoCtaItemAcervo } from "../BotaoCtaItemAcervo";

export interface PropriedadesSobreposicaoEditorialItem {
  readonly pagina: ConteudoPaginaPublicada;
  readonly tipo: "produtos" | "servicos";
  readonly classeTitulo: string;
  readonly item: ProdutoCatalogo | ServicoOrganizacao;
  readonly configuracaoCta?: ConfiguracaoCtaAcervo;
  readonly whatsappFallbackOpcional?: string;
  readonly aoAcionarMicrofluxo?: (microfluxoId: string) => void;
  readonly curtido: boolean;
  readonly totalCurtidas: number;
  readonly totalEnvios: number;
  readonly aoAlternarCurtida: () => void;
  readonly compartilhadoRecentemente: boolean;
  readonly aoCompartilhar: () => void;
  readonly aoAbrirDetalhes: () => void;
  readonly temProximoItem?: boolean;
  readonly aoIrParaProximoItem?: () => void;
  readonly barraCategorias?: ReactNode;
  readonly estaContido?: boolean;
}

export function SobreposicaoEditorialItem({
  pagina,
  tipo,
  classeTitulo,
  item,
  configuracaoCta,
  whatsappFallbackOpcional,
  aoAcionarMicrofluxo,
  curtido,
  totalCurtidas,
  totalEnvios,
  aoAlternarCurtida,
  compartilhadoRecentemente,
  aoCompartilhar,
  aoAbrirDetalhes,
  temProximoItem = false,
  aoIrParaProximoItem,
  barraCategorias,
  estaContido = false,
}: PropriedadesSobreposicaoEditorialItem) {
  const ehProduto = "especificacoesCurtas" in item;
  const precoCentavos = ehProduto ? item.precoCentavos : item.precoBaseCentavos;
  const rotuloPreco = formatarApresentacaoPrecoItem({
    centavos: precoCentavos,
    rotuloOpcional: item.rotuloPrecoOpcional,
  });
  const subInfo = ehProduto
    ? obterRotuloDisponibilidade(item.disponibilidade, "produtos")
    : item.disponibilidade
      ? [obterRotuloDisponibilidade(item.disponibilidade, "servicos"), item.prazoOuDuracao]
        .filter(Boolean)
        .join(" · ")
      : item.prazoOuDuracao;

  return (
    <>
      {/* Bloco editorial superior (título e subtítulo acima da mídia) */}
      <div
        className={combinarClasses(
          "pointer-events-none absolute inset-x-0 top-0 z-10 bg-gradient-to-b from-black/75 via-black/35 to-transparent px-5 pt-[max(4.5rem,calc(env(safe-area-inset-top)+3.5rem))] pb-14",
          !estaContido && "lg:hidden",
        )}
      >
        <div className="max-w-[85%] space-y-1.5">
          {item.categoria ? (
            <p className="text-[10px] font-medium tracking-[0.16em] text-white/65 uppercase">
              {item.categoria}
            </p>
          ) : null}

          <h2
            className={combinarClasses(
              "line-clamp-2 text-[1.75rem] font-semibold leading-[1.08] tracking-tight text-white drop-shadow-xs sm:text-[2rem]",
              classeTitulo,
            )}
          >
            {item.nome}
          </h2>

          {item.resumo?.trim() ? (
            <p className="line-clamp-2 text-[13px] leading-snug text-white/75">
              {item.resumo}
            </p>
          ) : null}
          <div className="pointer-events-auto pt-0.5">
            <button
              type="button"
              onClick={aoAbrirDetalhes}
              className="inline-flex cursor-pointer items-center rounded-full border border-white bg-white px-3 py-1 text-[11px] font-medium text-neutral-900 transition hover:bg-white/90"
            >
              Detalhes
            </button>
          </div>
        </div>
      </div>

      {/* Coluna lateral direita: Curtir + Compartilhar */}
      <div
        className={combinarClasses(
          "absolute right-3 z-20 flex flex-col items-center gap-4",
          barraCategorias ? "bottom-[204px]" : "bottom-[172px]",
        )}
      >
        <button
          type="button"
          onClick={aoAlternarCurtida}
          aria-label={curtido ? "Descurtir" : "Curtir"}
          aria-pressed={curtido}
          className="flex min-h-11 min-w-11 cursor-pointer flex-col items-center justify-center gap-1 text-white drop-shadow-md transition-transform active:scale-90"
        >
          <Heart
            className={combinarClasses(
              "h-7 w-7 transition-colors",
              curtido ? "fill-rose-500 text-rose-500" : "text-white",
            )}
            aria-hidden="true"
          />
          {totalCurtidas > 0 ? (
            <span className="text-[11px] font-medium text-white/90 tabular-nums">
              {totalCurtidas}
            </span>
          ) : null}
        </button>

        <button
          type="button"
          onClick={aoCompartilhar}
          aria-label="Compartilhar item"
          className="flex min-h-11 min-w-11 cursor-pointer flex-col items-center justify-center gap-1 text-white drop-shadow-md transition-transform active:scale-90"
        >
          {compartilhadoRecentemente ? (
            <Check className="h-7 w-7 text-emerald-400" aria-hidden="true" />
          ) : (
            <Send className="h-7 w-7 text-white" aria-hidden="true" />
          )}
          {compartilhadoRecentemente ? (
            <span className="text-[10px] font-medium text-emerald-300">Copiado</span>
          ) : totalEnvios > 0 ? (
            <span className="text-[11px] font-medium text-white/90 tabular-nums">
              {totalEnvios}
            </span>
          ) : null}
        </button>
      </div>

      {/* Rodapé comercial: Categorias (opcional) + Preço (20px) + CTA compacto */}
      <div
        className={combinarClasses(
          "pointer-events-none absolute inset-x-0 bottom-0 z-10 bg-gradient-to-t from-black/85 via-black/45 to-transparent px-5 pt-16 pb-[max(1.25rem,env(safe-area-inset-bottom))]",
          !estaContido && "lg:hidden",
        )}
      >
        {barraCategorias ? (
          <div className="pointer-events-auto mb-[22px]">{barraCategorias}</div>
        ) : null}

        <div className="pointer-events-auto flex items-end justify-between gap-3">
          <div className="min-w-0">
            <p className="text-xl font-semibold tracking-tight text-white tabular-nums">
              {rotuloPreco.includes(" / ") ? (
                <>
                  {rotuloPreco.split(" / ")[0]}
                  <span className="text-base font-normal text-white/65">
                    {" "}
                    / {rotuloPreco.split(" / ").slice(1).join(" / ")}
                  </span>
                </>
              ) : (
                rotuloPreco
              )}
            </p>
            {subInfo ? (
              <div className="mt-0.5 flex items-center gap-2 text-[11px] text-white/65">
                <span>{subInfo}</span>
              </div>
            ) : null}
          </div>

          <div className="shrink-0">
            <BotaoCtaItemAcervo
              pagina={pagina}
              tipo={tipo}
              itemId={item.id}
              itemNome={item.nome}
              configuracaoCta={configuracaoCta}
              whatsappFallbackOpcional={whatsappFallbackOpcional}
              aoIniciarMicrofluxo={aoAcionarMicrofluxo}
              className="h-11 rounded-full px-5 text-[13px] font-semibold tracking-wide"
            />
          </div>
        </div>

        {temProximoItem ? (
          <div className="pointer-events-auto mt-5 flex justify-center">
            <button
              type="button"
              onClick={aoIrParaProximoItem}
              aria-label="Ver mais"
              className="inline-flex h-9 w-9 cursor-pointer items-center justify-center rounded-full border border-white/25 bg-white/15 text-white backdrop-blur-xs transition hover:bg-white/25"
            >
              <motion.span
                aria-hidden="true"
                animate={{ y: [0, 3, 0] }}
                transition={{ duration: 1.8, repeat: Infinity, ease: "easeInOut" }}
                className="inline-flex"
              >
                <ChevronDown className="h-4 w-4ok" />
              </motion.span>
            </button>
          </div>
        ) : null}
      </div>
    </>
  );
}
