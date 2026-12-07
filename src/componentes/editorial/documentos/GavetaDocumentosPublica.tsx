"use client";

import { useEffect, useState } from "react";
import * as DialogoPrimitivo from "@radix-ui/react-dialog";
import type { ConteudoPaginaPublicada } from "@/dominio/entidades/paginaPublicada";
import type { DocumentoOrganizacao } from "@/dominio/entidades/documentoDigital";
import { listarDocumentosOrganizacaoCliente } from "@/infraestrutura/documentos/servicoDocumentoCliente";
import { useAmbienteVitrine } from "../contextoAmbienteVitrine";
import { VisualizadorCardapioTelaCheia } from "./VisualizadorCardapioTelaCheia";

interface PropriedadesGavetaDocumentosPublica {
  readonly aberto: boolean;
  readonly aoFechar: () => void;
  readonly pagina: ConteudoPaginaPublicada;
  readonly documentoIdPreferido?: string;
}

export function GavetaDocumentosPublica({
  aberto,
  aoFechar,
  pagina,
  documentoIdPreferido,
}: PropriedadesGavetaDocumentosPublica) {
  const [documentos, setDocumentos] = useState<readonly DocumentoOrganizacao[] | null>(null);
  const [carregando, setCarregando] = useState(false);
  const { containerPortal } = useAmbienteVitrine();
  const classePosicao = containerPortal ? "absolute inset-0" : "fixed inset-0";

  useEffect(() => {
    if (!aberto) {
      setDocumentos(null);
      return;
    }
    let ativo = true;
    setCarregando(true);
    listarDocumentosOrganizacaoCliente(pagina.organizacaoId)
      .then((lista) => {
        if (!ativo) return;
        const ativos = lista.filter((item) => item.ativo && item.paginas.length > 0);
        if (documentoIdPreferido) {
          setDocumentos(ativos.filter((item) => item.id === documentoIdPreferido));
        } else {
          setDocumentos(ativos);
        }
      })
      .catch(() => {
        if (ativo) setDocumentos([]);
      })
      .finally(() => {
        if (ativo) setCarregando(false);
      });
    return () => {
      ativo = false;
    };
  }, [aberto, pagina.organizacaoId, documentoIdPreferido]);

  return (
    <DialogoPrimitivo.Root
      open={aberto}
      onOpenChange={(proximo) => {
        if (!proximo) aoFechar();
      }}
    >
      <DialogoPrimitivo.Portal container={containerPortal ?? undefined}>
        <DialogoPrimitivo.Overlay className={`${classePosicao} z-40 bg-black/60 backdrop-blur-xs`} />
        <DialogoPrimitivo.Content
          className={`${classePosicao} z-50 overflow-y-auto bg-[var(--editorial-fundo,#0a0a0a)] focus:outline-hidden`}
        >
          <DialogoPrimitivo.Title className="sr-only">Documentos</DialogoPrimitivo.Title>
          {carregando ? (
            <div className="flex min-h-full items-center justify-center">
              <p className="text-xs text-[var(--editorial-texto-secundario)]">
                Carregando documentos...
              </p>
            </div>
          ) : (
            <VisualizadorCardapioTelaCheia
              pagina={pagina}
              cardapios={documentos ?? []}
              aoVoltar={aoFechar}
            />
          )}
        </DialogoPrimitivo.Content>
      </DialogoPrimitivo.Portal>
    </DialogoPrimitivo.Root>
  );
}
