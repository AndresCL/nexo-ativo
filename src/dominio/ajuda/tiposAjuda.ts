export type IdentificadorCategoriaAjuda =
  | "primeiros-passos"
  | "aparencia"
  | "acervos"
  | "experiencias"
  | "agenda-solicitacoes"
  | "divulgacao-metricas"
  | "conta-plano";

export interface CategoriaAjuda {
  readonly id: IdentificadorCategoriaAjuda;
  readonly rotulo: string;
  readonly descricao: string;
}

export interface PassoGuiaAjuda {
  readonly titulo: string;
  readonly detalhe: string;
}

export interface ArtigoAjuda {
  readonly id: string;
  readonly categoriaId: IdentificadorCategoriaAjuda;
  readonly titulo: string;
  readonly resumo: string;
  readonly tempoLeituraMinutos: number;
  readonly destaqueInicioRapido?: boolean;
  readonly rotasRelacionadas: readonly string[];
  readonly caminhoAcaoPainel?: string;
  readonly rotuloAcaoPainel?: string;
  readonly palavrasChave: readonly string[];
  readonly passos: readonly PassoGuiaAjuda[];
  readonly dicas?: readonly string[];
  readonly urlVideoYoutube?: string;
}

export type OrigemAjuda = "gaveta" | "pagina";

export interface RastreadorEventosAjuda {
  registrarAberturaAjuda(rotaAtual: string, origem: OrigemAjuda): void;
  registrarVisualizacaoArtigo(artigoId: string, origem: OrigemAjuda): void;
  registrarBuscaSemResultado(termoBruto: string, origem: OrigemAjuda): void;
  registrarFeedbackArtigo(artigoId: string, ajudou: boolean, origem: OrigemAjuda): void;
}

