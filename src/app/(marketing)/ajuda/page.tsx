import type { Metadata } from "next";
import Link from "next/link";
import { ArrowLeft, BookOpen } from "lucide-react";
import { ConteudoCentralAjuda } from "@/componentes/ajuda/ConteudoCentralAjuda";
import { CartaoSuperficie } from "@/componentes/interface/CartaoSuperficie";

export const metadata: Metadata = {
  title: "Central de Ajuda",
  description:
    "Guias simples e passo a passo para configurar sua vitrine digital, agenda, catálogos, links e solicitações no Nexo Ativo.",
  alternates: {
    canonical: "/ajuda",
  },
};

export default async function PaginaCentralAjuda({
  searchParams,
}: {
  readonly searchParams: Promise<{ guia?: string }>;
}) {
  const { guia } = await searchParams;

  return (
    <main className="min-h-screen bg-marfim-100/60 px-4 py-10 sm:px-6 lg:px-8">
      <div className="mx-auto max-w-3xl space-y-6">
        <div className="flex items-center justify-between gap-3">
          <Link
            href="/"
            className="inline-flex items-center gap-2 text-xs font-medium text-mineral-600 transition-colors hover:text-mineral-950"
          >
            <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Voltar para a página inicial</span>
          </Link>
          <Link
            href="/painel"
            className="text-xs font-semibold text-mineral-900 underline-offset-4 hover:underline"
          >
            Ir para meu painel
          </Link>
        </div>

        <CartaoSuperficie preenchimento="amplo" className="space-y-6 bg-white/90 shadow-xs">
          <header className="border-b border-marfim-200 pb-5">
            <div className="inline-flex items-center gap-2 rounded-full bg-mineral-100 px-3 py-1 text-xs font-semibold uppercase tracking-wider text-mineral-700">
              <BookOpen className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Central de Ajuda</span>
            </div>
            <h1 className="mt-3 font-serif text-3xl font-bold tracking-tight text-mineral-950 sm:text-4xl">
              Como usar o Nexo Ativo
            </h1>
            <p className="mt-2 text-sm text-mineral-600">
              Tutoriais curtos e passo a passo, em linguagem simples, para você configurar cada
              funcionalidade sem complicação.
            </p>
          </header>

          <ConteudoCentralAjuda origem="pagina" artigoInicialId={guia ?? null} />
        </CartaoSuperficie>
      </div>
    </main>
  );
}

