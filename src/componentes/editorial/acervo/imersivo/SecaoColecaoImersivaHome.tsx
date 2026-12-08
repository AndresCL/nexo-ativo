import { useMemo } from "react";
import Image from "next/image";
import { ChevronRight, Sparkles } from "lucide-react";
import type { ProdutoCatalogo, ServicoOrganizacao } from "@/dominio/entidades/catalogoConteudo";
import {
  adaptarProdutosParaColecao,
  adaptarServicosParaColecao,
} from "@/dominio/editorial/filtroCatalogoAcervo";

const LIMITE_CARDS_STRIP_IMERSIVO = 8;

interface PropriedadesSecaoColecaoImersivaHome {
  readonly tipo: "produtos" | "servicos";
  readonly tituloSecao?: string;
  readonly produtos?: readonly ProdutoCatalogo[];
  readonly servicos?: readonly ServicoOrganizacao[];
  readonly aoAbrirImersivo?: (itemId?: string) => void;
}

export function SecaoColecaoImersivaHome({
  tipo,
  tituloSecao,
  produtos = [],
  servicos = [],
  aoAbrirImersivo,
}: PropriedadesSecaoColecaoImersivaHome) {
  const itensAdaptados = useMemo(
    () =>
      tipo === "produtos"
        ? adaptarProdutosParaColecao(produtos)
        : adaptarServicosParaColecao(servicos),
    [tipo, produtos, servicos],
  );

  if (itensAdaptados.length === 0) return null;

  const itensVisiveis = itensAdaptados.slice(0, LIMITE_CARDS_STRIP_IMERSIVO);
  const quantidadeRestante = itensAdaptados.length - itensVisiveis.length;
  const rotuloSecao = tituloSecao || (tipo === "produtos" ? "Catálogo" : "Serviços");

  return (
    <section className="w-full space-y-2.5" aria-label={rotuloSecao}>
      <div className="flex items-center justify-between px-1">
        <h2 className="text-sm font-semibold tracking-tight text-texto-primario">
          {rotuloSecao}
        </h2>
        <button
          type="button"
          onClick={() => aoAbrirImersivo?.()}
          className="inline-flex items-center gap-1 text-xs font-medium text-[var(--editorial-texto-secundario)] hover:underline cursor-pointer"
        >
          <span>Ver todos</span>
          <ChevronRight className="size-3.5" aria-hidden="true" />
        </button>
      </div>

      <div
        className="flex gap-2.5 overflow-x-auto pb-1 snap-x snap-mandatory [-ms-overflow-style:none] [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
        role="list"
        aria-label={rotuloSecao}
      >
        {itensVisiveis.map((item) => (
          <button
            key={item.id}
            type="button"
            role="listitem"
            onClick={() => aoAbrirImersivo?.(item.id)}
            className="group relative aspect-[9/16] w-28 shrink-0 snap-start overflow-hidden rounded-2xl border border-white/10 bg-black/25 text-left transition-transform duration-300 hover:scale-[1.02] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--editorial-texto)] sm:w-32 cursor-pointer"
          >
            {item.urlImagem ? (
              <Image
                src={item.urlImagem}
                alt={item.nome}
                fill
                sizes="(max-width: 640px) 112px, 128px"
                className="object-cover transition-transform duration-500 group-hover:scale-105"
              />
            ) : (
              <div className="flex h-full w-full items-center justify-center bg-gradient-to-br from-white/10 to-white/5">
                <Sparkles className="size-5 text-white/40" aria-hidden="true" />
              </div>
            )}

            <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-black/80 via-black/15 to-transparent" />

            <div className="pointer-events-none absolute inset-x-0 bottom-0 flex items-end justify-between gap-1.5 p-2.5">
              <p className="line-clamp-2 text-xs font-medium leading-tight text-white drop-shadow-sm">
                {item.nome}
              </p>
              <ChevronRight className="size-3.5 shrink-0 text-white/80" aria-hidden="true" />
            </div>
          </button>
        ))}

        {quantidadeRestante > 0 ? (
          <button
            type="button"
            role="listitem"
            onClick={() => aoAbrirImersivo?.()}
            className="group relative flex aspect-[9/16] w-28 shrink-0 snap-start flex-col items-center justify-center gap-2 overflow-hidden rounded-2xl border border-dashed border-white/25 bg-white/5 p-3 text-center transition-all duration-300 hover:scale-[1.02] hover:border-white/40 hover:bg-white/10 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--editorial-texto)] sm:w-32 cursor-pointer"
          >
            <div className="space-y-0.5">
              <p className="text-base font-semibold text-white">+{quantidadeRestante}</p>
              <p className="text-xs font-medium text-white/75">Ver mais</p>
            </div>
          </button>
        ) : null}
      </div>
    </section>
  );
}

