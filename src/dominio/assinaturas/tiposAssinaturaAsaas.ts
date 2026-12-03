import type {
  CodigoPlanoAssinatura,
  SituacaoResumoAssinatura,
} from "../entidades/autenticacaoEOrganizacao";

export type CicloCobrancaPlano = "mensal" | "semestral" | "anual";

export type CicloCobrancaContratacao = "semestral" | "anual";

export type ModalidadePagamentoPlano = "a_vista" | "parcelado";

export type ModalidadeContratoAssinatura = ModalidadePagamentoPlano | "recorrente";

export interface OfertaComercialPlano {
  readonly ciclo: CicloCobrancaContratacao;
  readonly modalidade: ModalidadePagamentoPlano;
  readonly mesesCobertura: 6 | 12;
  readonly quantidadeParcelas: 1 | 6 | 12;
  readonly valorTotalCentavos: number;
  readonly valorParcelaCentavos: number;
  readonly valorMensalEquivalenteCentavos: number;
  readonly percentualDescontoAVista: number;
}

export const DIAS_JANELA_RENOVACAO_ANTECIPADA = 30;
export const DIAS_CARENCIA_APOS_VIGENCIA = 7;

export type FormaPagamentoAsaas = "BOLETO" | "CREDIT_CARD" | "PIX" | "UNDEFINED";

export type SituacaoCobrancaAsaas =
  | "PENDING"
  | "RECEIVED"
  | "CONFIRMED"
  | "OVERDUE"
  | "REFUNDED"
  | "CANCELLED"
  | "RECEIVED_IN_CASH_UNDONE"
  | "CHARGEBACK_REQUESTED"
  | "CHARGEBACK_DISPUTE"
  | "AWAITING_CHARGEBACK_REVERSAL"
  | "DUNNING_REQUESTED"
  | "DUNNING_RECEIVED"
  | "AWAITING_RISK_ANALYSIS";

export type EventoWebhookAsaas =
  | "PAYMENT_CREATED"
  | "PAYMENT_AWAITING_RISK_ANALYSIS"
  | "PAYMENT_APPROVED_BY_RISK_ANALYSIS"
  | "PAYMENT_REPROVED_BY_RISK_ANALYSIS"
  | "PAYMENT_AUTHORIZED"
  | "PAYMENT_UPDATED"
  | "PAYMENT_CONFIRMED"
  | "PAYMENT_RECEIVED"
  | "PAYMENT_CREDIT_CARD_CAPTURE_REFUSED"
  | "PAYMENT_ANTICIPATED"
  | "PAYMENT_OVERDUE"
  | "PAYMENT_DELETED"
  | "PAYMENT_RESTORED"
  | "PAYMENT_REFUNDED"
  | "PAYMENT_PARTIALLY_REFUNDED"
  | "PAYMENT_REFUND_IN_PROGRESS"
  | "PAYMENT_CHARGEBACK_REQUESTED"
  | "PAYMENT_CHARGEBACK_DISPUTE"
  | "PAYMENT_AWAITING_CHARGEBACK_REVERSAL"
  | "PAYMENT_DUNNING_RECEIVED"
  | "PAYMENT_DUNNING_REQUESTED"
  | "PAYMENT_BANK_SLIP_VIEWED"
  | "PAYMENT_CHECKOUT_VIEWED"
  | "SUBSCRIPTION_CREATED"
  | "SUBSCRIPTION_UPDATED"
  | "SUBSCRIPTION_INACTIVATED"
  | "SUBSCRIPTION_DELETED"
  | "SUBSCRIPTION_SPLIT_DISABLED";

export interface DefinicaoPlanoComercial {
  readonly codigo: CodigoPlanoAssinatura;
  readonly nome: string;
  readonly descricao: string;
  readonly mensalidadeCentavos: number;
  readonly ofertas?: readonly OfertaComercialPlano[];
  readonly limiteProfissionaisAtivos: number;
  readonly limiteEnviosEmailMensal: number;
  readonly valorImplantacaoAssistidaCentavos?: number;
  readonly destaques: readonly string[];
}

export const OFERTAS_PLANO_PRO: readonly OfertaComercialPlano[] = [
  {
    ciclo: "semestral",
    modalidade: "parcelado",
    mesesCobertura: 6,
    quantidadeParcelas: 6,
    valorTotalCentavos: 94200, // 6x R$ 157,00
    valorParcelaCentavos: 15700,
    valorMensalEquivalenteCentavos: 15700,
    percentualDescontoAVista: 0,
  },
  {
    ciclo: "semestral",
    modalidade: "a_vista",
    mesesCobertura: 6,
    quantidadeParcelas: 1,
    valorTotalCentavos: 84800, // R$ 848,00 (10% off no Pix)
    valorParcelaCentavos: 84800,
    valorMensalEquivalenteCentavos: 14133,
    percentualDescontoAVista: 10,
  },
  {
    ciclo: "anual",
    modalidade: "parcelado",
    mesesCobertura: 12,
    quantidadeParcelas: 12,
    valorTotalCentavos: 164400, // 12x R$ 137,00
    valorParcelaCentavos: 13700,
    valorMensalEquivalenteCentavos: 13700,
    percentualDescontoAVista: 0,
  },
  {
    ciclo: "anual",
    modalidade: "a_vista",
    mesesCobertura: 12,
    quantidadeParcelas: 1,
    valorTotalCentavos: 148000, // R$ 1.480,00 (10% off no Pix)
    valorParcelaCentavos: 148000,
    valorMensalEquivalenteCentavos: 12333,
    percentualDescontoAVista: 10,
  },
] as const;

export const CATALOGO_PLANOS_FLUXO: Readonly<
  Record<CodigoPlanoAssinatura, DefinicaoPlanoComercial>
> = {
  avaliacao_inicial: {
    codigo: "avaliacao_inicial",
    nome: "Avaliação Inicial",
    descricao: "Período de boas-vindas para estruturação da presença digital e catálogo.",
    mensalidadeCentavos: 0,
    limiteProfissionaisAtivos: 1,
    limiteEnviosEmailMensal: 500,
    destaques: [
      "Acesso completo ao editor visual e microfluxos",
      "Estruturação de portfólio, serviços e produtos",
      "Disponibilização da prévia privada",
    ],
  },
  pro: {
    codigo: "pro",
    nome: "Pro",
    descricao:
      "Para profissionais autônomos, clínicas, estúdios e equipes que exigem presença digital autoral, cartões individuais e conversão de excelência.",
    mensalidadeCentavos: 13700, // Referência mensal equivalente no plano anual parcelado (12x R$ 137)
    ofertas: OFERTAS_PLANO_PRO,
    limiteProfissionaisAtivos: 10,
    limiteEnviosEmailMensal: 5000,
    valorImplantacaoAssistidaCentavos: 29700, // R$ 297 opcional
    destaques: [
      "Vitrine autoral com editor visual",
      "Serviços, produtos, portfólio e vídeos",
      "Agenda online integrada",
      "Experiências interativas e qualificação de leads",
      "Até 10 profissionais com cartões, vCard e QR Code",
      "Avaliações do Google, métricas e links rastreáveis",
      "Notificações automáticas por WhatsApp e e-mail",
      "Suporte técnico para uso da plataforma (edição pelo cliente)",
    ],
  },
  equipe: {
    codigo: "equipe",
    nome: "Pro",
    descricao:
      "Para profissionais autônomos, clínicas, estúdios e equipes que exigem presença digital autoral, cartões individuais e conversão de excelência.",
    mensalidadeCentavos: 13700,
    ofertas: OFERTAS_PLANO_PRO,
    limiteProfissionaisAtivos: 10,
    limiteEnviosEmailMensal: 5000,
    valorImplantacaoAssistidaCentavos: 29700,
    destaques: [
      "Vitrine autoral com editor visual",
      "Serviços, produtos, portfólio e vídeos",
      "Agenda online integrada",
      "Experiências interativas e qualificação de leads",
      "Até 10 profissionais com cartões, vCard e QR Code",
      "Avaliações do Google, métricas e links rastreáveis",
      "Notificações automáticas por WhatsApp e e-mail",
      "Suporte técnico para uso da plataforma (edição pelo cliente)",
    ],
  },
  personalizado: {
    codigo: "personalizado",
    nome: "Empresarial",
    descricao:
      "Projetos e integrações sob medida para redes, concessionárias e operações com fluxos personalizados.",
    mensalidadeCentavos: 0,
    limiteProfissionaisAtivos: 999,
    limiteEnviosEmailMensal: 10000,
    destaques: [
      "Tudo do Plano Pro, mais:",
      "Múltiplas unidades e limites personalizados",
      "Integrações com CRM, ERP, APIs e webhooks",
      "Implantação assistida e consultoria editorial",
      "Atendimento prioritário pela equipe fundadora",
    ],
  },
};

export interface DadosCadastroFiscalAssinante {
  readonly nomeOuRazaoSocial: string;
  readonly cpfOuCnpj: string;
  readonly email: string;
  readonly telefone?: string;
  readonly cep?: string;
  readonly enderecoNumero?: string;
}

export interface RegistroClienteAsaas {
  readonly id: string;
  readonly organizacaoId: string;
  readonly clienteAsaasId: string;
  readonly cpfOuCnpj: string;
  readonly criadoEmIso: string;
  readonly atualizadoEmIso: string;
}

export interface RegistroAssinaturaAsaas {
  readonly id: string;
  readonly organizacaoId: string;
  readonly assinaturaAsaasId?: string;
  readonly cobrancaAsaasId?: string;
  readonly parcelamentoAsaasId?: string;
  readonly cobrancaPendenteId?: string;
  readonly parcelamentoPendenteId?: string;
  readonly ultimoContratoAtivadoId?: string;
  readonly planoCodigo: CodigoPlanoAssinatura;
  readonly cicloCobranca?: CicloCobrancaPlano;
  readonly modalidadePagamento?: ModalidadeContratoAssinatura;
  readonly quantidadeParcelas?: number;
  readonly valorTotalCicloCentavos?: number;
  readonly valorMensalCentavos: number;
  readonly valorLiquidoMensalCentavos?: number;
  readonly situacaoAsaas: string;
  readonly situacaoInterna: SituacaoResumoAssinatura;
  readonly urlFaturaOuCheckout?: string;
  readonly contratouImplantacaoAssistida: boolean;
  readonly valorImplantacaoCentavos?: number;
  readonly proximoVencimentoIso?: string;
  readonly canceladaEmIso?: string;
  readonly vigenciaAteIso?: string;
  readonly lembretesRenovacaoEnviados?: Readonly<Record<string, string>>;
  readonly criadoEmIso: string;
  readonly atualizadoEmIso: string;
}

export interface CobrancaHistoricoAsaas {
  readonly id: string;
  readonly organizacaoId: string;
  readonly cobrancaAsaasId: string;
  readonly assinaturaAsaasId?: string;
  readonly parcelamentoAsaasId?: string;
  readonly numeroParcela?: number;
  readonly mesesCobertura?: number;
  readonly valorCentavos: number;
  readonly valorLiquidoCentavos?: number;
  readonly formaPagamento: FormaPagamentoAsaas;
  readonly situacao: SituacaoCobrancaAsaas;
  readonly dataVencimentoIso: string;
  readonly urlFaturaOuComprovante?: string;
  readonly dataPagamentoIso?: string;
  readonly criadoEmIso: string;
  readonly atualizadoEmIso: string;
}

/**
 * Converte um valor em reais (`97.00`) para centavos inteiros (`9700`).
 */
export function converterReaisParaCentavosInteiros(valorReais: number): number {
  return Math.round(valorReais * 100);
}

/**
 * Resolve a oferta comercial oficial do catálogo a partir do plano, ciclo e modalidade.
 */
export function obterOfertaComercialPlano(
  planoCodigo: CodigoPlanoAssinatura,
  ciclo: CicloCobrancaContratacao,
  modalidade: ModalidadePagamentoPlano,
): OfertaComercialPlano | undefined {
  const definicao = CATALOGO_PLANOS_FLUXO[planoCodigo];
  return definicao?.ofertas?.find(
    (oferta) => oferta.ciclo === ciclo && oferta.modalidade === modalidade,
  );
}

export function obterMesesCoberturaCiclo(ciclo?: CicloCobrancaPlano): number {
  if (ciclo === "anual") return 12;
  if (ciclo === "semestral") return 6;
  return 1;
}

/**
 * Soma `meses` a uma data ISO (`YYYY-MM-DD`) de forma determinística em UTC.
 */
export function adicionarMesesDataIso(dataBaseIso: string, meses: number): string {
  const limpa = dataBaseIso.slice(0, 10);
  const [anoStr, mesStr, diaStr] = limpa.split("-");
  const ano = Number(anoStr);
  const mes = Number(mesStr);
  const dia = Number(diaStr);

  if (!Number.isFinite(ano) || !Number.isFinite(mes) || !Number.isFinite(dia)) {
    const fallback = new Date();
    fallback.setUTCMonth(fallback.getUTCMonth() + meses);
    return fallback.toISOString().slice(0, 10);
  }

  const alvo = new Date(Date.UTC(ano, mes - 1 + meses, 1));
  const ultimoDiaMesAlvo = new Date(
    Date.UTC(alvo.getUTCFullYear(), alvo.getUTCMonth() + 1, 0),
  ).getUTCDate();
  alvo.setUTCDate(Math.min(dia, ultimoDiaMesAlvo));
  return alvo.toISOString().slice(0, 10);
}

/**
 * Calcula quantos dias faltam até `vigenciaAteIso` (positivo = futuro, 0 = hoje, negativo = expirado).
 */
export function calcularDiasRestantesVigencia(
  vigenciaAteIso: string | undefined,
  agora: Date = new Date(),
): number | null {
  if (!vigenciaAteIso) return null;
  const hojeIso = agora.toISOString().slice(0, 10);
  const inicioHoje = Date.parse(`${hojeIso}T00:00:00.000Z`);
  const fimVigencia = Date.parse(`${vigenciaAteIso.slice(0, 10)}T00:00:00.000Z`);
  if (Number.isNaN(inicioHoje) || Number.isNaN(fimVigencia)) return null;
  return Math.round((fimVigencia - inicioHoje) / 86_400_000);
}

/**
 * Indica se o contrato semestral/anual está elegível para renovação antecipada ou pós-vencimento.
 */
export function podeRenovarContratoAtual(
  assinatura: Pick<RegistroAssinaturaAsaas, "cicloCobranca" | "assinaturaAsaasId" | "vigenciaAteIso"> | null,
  vigenciaAteIsoFallback?: string,
  agora: Date = new Date(),
): boolean {
  if (!assinatura) return false;
  // Assinaturas mensais legadas renovam automaticamente no Asaas
  if (assinatura.assinaturaAsaasId && (!assinatura.cicloCobranca || assinatura.cicloCobranca === "mensal")) {
    return false;
  }
  const vigencia = assinatura.vigenciaAteIso ?? vigenciaAteIsoFallback;
  const diasRestantes = calcularDiasRestantesVigencia(vigencia, agora);
  if (diasRestantes === null) return false;
  return diasRestantes <= DIAS_JANELA_RENOVACAO_ANTECIPADA;
}

/**
 * Gera um rótulo legível do contrato para o painel do cliente e para o painel do founder,
 * diferenciando legados mensais (ex.: R$ 67, R$ 87) dos ciclos semestral e anual.
 */
export function formatarRotuloContratoAssinatura(
  assinatura: Pick<
    RegistroAssinaturaAsaas,
    | "cicloCobranca"
    | "modalidadePagamento"
    | "quantidadeParcelas"
    | "valorMensalCentavos"
    | "valorTotalCicloCentavos"
    | "assinaturaAsaasId"
  >,
): string {
  const formatarReais = (centavos: number) =>
    (centavos / 100).toLocaleString("pt-BR", {
      style: "currency",
      currency: "BRL",
    });

  const ciclo = assinatura.cicloCobranca ?? "mensal";
  if (ciclo === "mensal") {
    return `Mensal (legado) · ${formatarReais(assinatura.valorMensalCentavos)}/mês`;
  }

  const nomeCiclo = ciclo === "anual" ? "Anual" : "Semestral";
  const totalCentavos =
    assinatura.valorTotalCicloCentavos ??
    assinatura.valorMensalCentavos * obterMesesCoberturaCiclo(ciclo);

  if (assinatura.modalidadePagamento === "parcelado" && (assinatura.quantidadeParcelas ?? 1) > 1) {
    const parcelas = assinatura.quantidadeParcelas ?? obterMesesCoberturaCiclo(ciclo);
    const valorParcela = Math.round(totalCentavos / parcelas);
    return `${nomeCiclo} ${parcelas}x · ${formatarReais(valorParcela)}/mês`;
  }

  return `${nomeCiclo} à vista · ${formatarReais(totalCentavos)}`;
}

/**
 * Determina o estado da assinatura interna a partir de um evento de cobrança Asaas.
 */
export function mapearSituacaoCobrancaParaAssinatura(
  situacaoCobranca: SituacaoCobrancaAsaas,
): SituacaoResumoAssinatura {
  switch (situacaoCobranca) {
    case "CONFIRMED":
    case "RECEIVED":
      return "ativa";
    case "OVERDUE":
    case "DUNNING_REQUESTED":
    case "DUNNING_RECEIVED":
    case "AWAITING_CHARGEBACK_REVERSAL":
    case "CHARGEBACK_DISPUTE":
      return "inadimplente";
    case "REFUNDED":
      return "cancelada";
    case "PENDING":
    default:
      return "pendente_contratacao";
  }
}
