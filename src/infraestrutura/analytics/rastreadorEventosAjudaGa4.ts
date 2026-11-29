import { sanitizarTermoBuscaParaAnalytics } from "@/dominio/ajuda/buscarArtigosAjuda";
import type { OrigemAjuda, RastreadorEventosAjuda } from "@/dominio/ajuda/tiposAjuda";

declare global {
  interface Window {
    gtag?: (...args: unknown[]) => void;
  }
}

function dispararEventoGa4(nomeEvento: string, parametros: Record<string, string | boolean>) {
  if (typeof window === "undefined" || typeof window.gtag !== "function") {
    return;
  }
  window.gtag("event", nomeEvento, parametros);
}

export const rastreadorEventosAjudaGa4: RastreadorEventosAjuda = {
  registrarAberturaAjuda(rotaAtual: string, origem: OrigemAjuda) {
    dispararEventoGa4("ajuda_aberta", {
      rota_atual: rotaAtual || "/",
      origem,
    });
  },

  registrarVisualizacaoArtigo(artigoId: string, origem: OrigemAjuda) {
    dispararEventoGa4("ajuda_artigo_visualizado", {
      artigo_id: artigoId,
      origem,
    });
  },

  registrarBuscaSemResultado(termoBruto: string, origem: OrigemAjuda) {
    const termoSeguro = sanitizarTermoBuscaParaAnalytics(termoBruto);
    if (!termoSeguro) {
      return;
    }
    dispararEventoGa4("ajuda_busca_sem_resultado", {
      termo: termoSeguro,
      origem,
    });
  },

  registrarFeedbackArtigo(artigoId: string, ajudou: boolean, origem: OrigemAjuda) {
    dispararEventoGa4("ajuda_feedback", {
      artigo_id: artigoId,
      ajudou,
      origem,
    });
  },
};

