"use client";

import { useMemo } from "react";
import { Copy, Download, ExternalLink } from "lucide-react";
import type { LinkPublicoGerado } from "@/dominio/links/construtorLinksPublicos";
import { gerarSvgQrCode } from "@/dominio/servicos/geradorQrCodeSvg";
import { copiarTextoComAviso } from "@/componentes/interface/notificacoes/copiarTextoComAviso";

export interface PropriedadesCartaoLinkPronto {
  readonly link: LinkPublicoGerado;
  readonly subtitulo?: string;
  readonly statusInativo?: boolean;
  readonly exibirQrCode: boolean;
}

export function CartaoLinkPronto({
  link,
  subtitulo,
  statusInativo = false,
  exibirQrCode,
}: PropriedadesCartaoLinkPronto) {
  const dataUriSvg = useMemo(() => {
    if (!exibirQrCode) return null;
    const svg = gerarSvgQrCode(link.url, {
      tituloAcessivel: `QR Code para ${link.titulo}`,
    });
    return `data:image/svg+xml;utf8,${encodeURIComponent(svg)}`;
  }, [exibirQrCode, link.url, link.titulo]);

  return (
    <div className="flex flex-col gap-3 rounded-2xl border border-marfim-200/80 bg-white p-4 shadow-2xs transition-colors hover:border-marfim-300 sm:flex-row sm:items-center sm:justify-between">
      <div className="flex min-w-0 flex-1 items-start gap-3.5">
        {exibirQrCode && dataUriSvg ? (
          <div className="shrink-0 rounded-xl border border-marfim-200 bg-marfim-50/50 p-1.5">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={dataUriSvg}
              alt={`QR Code de ${link.titulo}`}
              width={72}
              height={72}
              className="h-[72px] w-[72px] rounded-md bg-white p-1"
            />
          </div>
        ) : null}

        <div className="min-w-0 flex-1 space-y-1">
          <div className="flex flex-wrap items-center gap-2">
            <h3 className="truncate text-sm font-semibold text-mineral-950">{link.titulo}</h3>
            {statusInativo ? (
              <span className="inline-flex shrink-0 items-center rounded-full border border-mineral-200 bg-mineral-50 px-2 py-0.5 text-[10px] font-medium text-mineral-600">
                Oculto
              </span>
            ) : null}
          </div>

          {subtitulo ? (
            <p className="truncate text-xs text-mineral-500">{subtitulo}</p>
          ) : (
            <p className="truncate text-xs text-mineral-500">{link.descricao}</p>
          )}

          <div className="pt-1">
            <p
              className="truncate rounded-lg bg-marfim-100/70 px-2.5 py-1.5 font-mono text-[11px] text-mineral-700"
              title={link.url}
            >
              {link.url}
            </p>
          </div>
        </div>
      </div>

      <div className="flex shrink-0 flex-wrap items-center gap-2 sm:flex-nowrap">
        <button
          type="button"
          onClick={() => void copiarTextoComAviso(link.url, "Link copiado.")}
          className="inline-flex h-9 flex-1 items-center justify-center gap-1.5 rounded-xl bg-mineral-950 px-3.5 text-xs font-semibold text-white transition hover:bg-mineral-800 active:scale-[0.99] sm:flex-none"
        >
          <Copy className="h-3.5 w-3.5" aria-hidden="true" />
          <span>Copiar</span>
        </button>

        {exibirQrCode && dataUriSvg ? (
          <a
            href={dataUriSvg}
            download={`${link.nomeArquivoQr}.svg`}
            className="inline-flex h-9 flex-1 items-center justify-center gap-1.5 rounded-xl border border-marfim-300 bg-white px-3 text-xs font-medium text-mineral-800 transition hover:bg-marfim-100/70 active:scale-[0.99] sm:flex-none"
          >
            <Download className="h-3.5 w-3.5 text-mineral-500" aria-hidden="true" />
            <span>Baixar SVG</span>
          </a>
        ) : null}

        <a
          href={link.url}
          target="_blank"
          rel="noreferrer"
          className="inline-flex h-9 items-center justify-center gap-1.5 rounded-xl border border-marfim-300 bg-white px-3 text-xs font-medium text-mineral-800 transition hover:bg-marfim-100/70 active:scale-[0.99]"
          title="Abrir link em nova aba"
        >
          <ExternalLink className="h-3.5 w-3.5 text-mineral-500" aria-hidden="true" />
          <span>Testar</span>
        </a>
      </div>
    </div>
  );
}

