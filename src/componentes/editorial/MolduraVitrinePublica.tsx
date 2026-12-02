"use client";

import { useEffect, useLayoutEffect, useMemo, useState, type CSSProperties, type ReactNode } from "react";
import {
  ContextoAmbienteVitrine,
  useAmbienteVitrine,
  type ValorContextoAmbienteVitrine,
} from "./contextoAmbienteVitrine";

const BREAKPOINT_DESKTOP_QUERY = "(min-width: 640px)";
const LARGURA_INTERNA_PX = 390;
const ALTURA_INTERNA_PX = 844;
const ESPESSURA_BORDA_PX = 4;
const MARGEM_VERTICAL_PX = 48;
const MARGEM_HORIZONTAL_PX = 32;
const ESCALA_MINIMA = 0.7;

const LARGURA_EXTERNA_PX = LARGURA_INTERNA_PX + ESPESSURA_BORDA_PX * 2;
const ALTURA_EXTERNA_PX = ALTURA_INTERNA_PX + ESPESSURA_BORDA_PX * 2;

const useIsomorphicLayoutEffect = typeof window !== "undefined" ? useLayoutEffect : useEffect;

export interface PropriedadesMolduraVitrinePublica {
  readonly children: ReactNode;
}

/**
 * Moldura exclusiva da vitrine pública:
 * - No mobile (< 640px): mantém fluxo e scroll nativos da janela, sem containerPortal.
 * - No desktop (>= 640px): preserva a proporção real de smartphone (390×844 / 9:19.5)
 *   com escala proporcional ao viewport e fornece containerPortal para restringir
 *   overlays full screen (detalhe de produto, reel, gavetas) à moldura do app.
 */
export function MolduraVitrinePublica({ children }: PropriedadesMolduraVitrinePublica) {
  const ambienteBase = useAmbienteVitrine();
  const [containerMoldura, setContainerMoldura] = useState<HTMLDivElement | null>(null);
  const [ehDesktop, setEhDesktop] = useState(false);
  const [escala, setEscala] = useState(1);

  useIsomorphicLayoutEffect(() => {
    const mediaQuery = window.matchMedia(BREAKPOINT_DESKTOP_QUERY);

    const atualizarLayout = () => {
      const desktopAtivo = mediaQuery.matches;
      setEhDesktop(desktopAtivo);

      if (!desktopAtivo) {
        setEscala(1);
        return;
      }

      const larguraDisponivel = Math.max(320, window.innerWidth - MARGEM_HORIZONTAL_PX);
      const alturaDisponivel = Math.max(320, window.innerHeight - MARGEM_VERTICAL_PX);
      const escalaX = larguraDisponivel / LARGURA_EXTERNA_PX;
      const escalaY = alturaDisponivel / ALTURA_EXTERNA_PX;
      const novaEscala = Math.max(ESCALA_MINIMA, Math.min(1, escalaX, escalaY));

      setEscala((atual) => (Math.abs(atual - novaEscala) > 0.002 ? novaEscala : atual));
    };

    atualizarLayout();

    mediaQuery.addEventListener("change", atualizarLayout);
    window.addEventListener("resize", atualizarLayout);
    return () => {
      mediaQuery.removeEventListener("change", atualizarLayout);
      window.removeEventListener("resize", atualizarLayout);
    };
  }, []);

  const valorAmbiente = useMemo<ValorContextoAmbienteVitrine>(
    () => ({
      ...ambienteBase,
      containerPortal: ehDesktop ? containerMoldura : null,
    }),
    [ambienteBase, ehDesktop, containerMoldura],
  );

  const estiloEspacador: CSSProperties | undefined = ehDesktop
    ? {
        width: `${LARGURA_EXTERNA_PX * escala}px`,
        height: `${ALTURA_EXTERNA_PX * escala}px`,
      }
    : undefined;

  const estiloMoldura: CSSProperties | undefined = ehDesktop
    ? {
        width: `${LARGURA_EXTERNA_PX}px`,
        height: `${ALTURA_EXTERNA_PX}px`,
        ...(escala < 1
          ? { transform: `scale(${escala})`, transformOrigin: "top left" }
          : undefined),
      }
    : undefined;

  return (
    <div className="flex min-h-dvh min-w-0 justify-center bg-mineral-950 sm:items-center sm:bg-white sm:px-4 sm:py-6">
      <div style={estiloEspacador} className="w-full sm:relative sm:shrink-0">
        <div
          ref={setContainerMoldura}
          style={estiloMoldura}
          className="min-h-dvh w-full bg-mineral-950 text-marfim-100 sm:relative sm:flex sm:h-[852px] sm:min-h-0 sm:w-[398px] sm:flex-col sm:overflow-hidden sm:rounded-[2rem] sm:border-4 sm:border-mineral-800 sm:shadow-2xl"
        >
          <div className="w-full sm:min-h-0 sm:flex-1 sm:overflow-x-hidden sm:overflow-y-auto sm:overscroll-contain sm:[scrollbar-width:thin]">
            <ContextoAmbienteVitrine.Provider value={valorAmbiente}>
              {children}
            </ContextoAmbienteVitrine.Provider>
          </div>
        </div>
      </div>
    </div>
  );
}

