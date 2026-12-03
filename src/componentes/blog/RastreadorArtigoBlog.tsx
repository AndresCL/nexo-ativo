"use client";

import Link from "next/link";
import { useEffect, useRef } from "react";
import type { ReactNode } from "react";
import type { ClusterEditorial } from "@/dominio/conteudo/artigosEditoriais";
import type { PosicaoCtaBlog, TipoCtaBlog } from "@/dominio/conteudo/rastreadorEventosBlog";
import { rastreadorEventosBlogGa4 } from "@/infraestrutura/analytics/rastreadorEventosBlogGa4";

interface PropriedadesRastreadorVisualizacao {
  readonly slug: string;
  readonly cluster: ClusterEditorial;
}

export function RastreadorVisualizacaoArtigoBlog({
  slug,
  cluster,
}: PropriedadesRastreadorVisualizacao) {
  const ultimoSlugRegistrado = useRef<string | null>(null);

  useEffect(() => {
    if (ultimoSlugRegistrado.current === slug) {
      return;
    }
    ultimoSlugRegistrado.current = slug;
    rastreadorEventosBlogGa4.registrarVisualizacaoArtigo({
      article_slug: slug,
      article_cluster: cluster,
    });
  }, [slug, cluster]);

  return null;
}

interface PropriedadesLinkCtaBlog {
  readonly href: string;
  readonly slug: string;
  readonly cluster: ClusterEditorial;
  readonly posicao: PosicaoCtaBlog;
  readonly tipo: TipoCtaBlog;
  readonly className?: string;
  readonly children: ReactNode;
}

export function LinkCtaBlog({
  href,
  slug,
  cluster,
  posicao,
  tipo,
  className,
  children,
}: PropriedadesLinkCtaBlog) {
  return (
    <Link
      href={href}
      className={className}
      onClick={() => {
        rastreadorEventosBlogGa4.registrarCliqueCta({
          article_slug: slug,
          article_cluster: cluster,
          cta_position: posicao,
          cta_type: tipo,
          destination: href,
        });
      }}
    >
      {children}
    </Link>
  );
}

interface PropriedadesLinkRelacionadoBlog {
  readonly href: string;
  readonly slugOrigem: string;
  readonly clusterOrigem: ClusterEditorial;
  readonly posicao: "contextual" | "continue_lendo";
  readonly className?: string;
  readonly children: ReactNode;
}

export function LinkRelacionadoBlog({
  href,
  slugOrigem,
  clusterOrigem,
  posicao,
  className,
  children,
}: PropriedadesLinkRelacionadoBlog) {
  return (
    <Link
      href={href}
      className={className}
      onClick={() => {
        rastreadorEventosBlogGa4.registrarCliqueArtigoRelacionado({
          article_slug: slugOrigem,
          article_cluster: clusterOrigem,
          cta_position: posicao,
          destination: href,
        });
      }}
    >
      {children}
    </Link>
  );
}

