import { FieldValue, type Firestore } from "firebase-admin/firestore";
import {
  adicionarMesesDataIso,
  CATALOGO_PLANOS_FLUXO,
  converterReaisParaCentavosInteiros,
  mapearSituacaoCobrancaParaAssinatura,
  obterMesesCoberturaCiclo,
  type CicloCobrancaPlano,
  type CobrancaHistoricoAsaas,
  type FormaPagamentoAsaas,
  type RegistroAssinaturaAsaas,
  type SituacaoCobrancaAsaas,
} from "../../../src/dominio/assinaturas/tiposAssinaturaAsaas";
import type {
  CodigoPlanoAssinatura,
  Organizacao,
  ResumoDireitosPlano,
  SituacaoResumoAssinatura,
} from "../../../src/dominio/entidades/autenticacaoEOrganizacao";
import { ErroValidacaoDominio } from "../../../src/dominio/erros/errosDominio";
import { esquemaPayloadWebhookAsaas } from "../../../src/validacoes/esquemasAssinaturaAsaas";

export interface ResultadoProcessamentoWebhookAsaas {
  readonly processado: boolean;
  readonly duplicado: boolean;
  readonly eventoId: string;
  readonly tipoEvento: string;
  readonly organizacaoId?: string;
  readonly situacaoAssinaturaAtualizada?: SituacaoResumoAssinatura;
}

/**
 * Processa de forma atômica e idempotente as notificações enviadas pelo Webhook oficial do Asaas.
 */
export async function executarProcessamentoWebhookAsaasTransacional(
  bancoDados: Firestore,
  payloadBruto: unknown,
): Promise<ResultadoProcessamentoWebhookAsaas> {
  const validacao = esquemaPayloadWebhookAsaas.safeParse(payloadBruto);
  if (!validacao.success) {
    console.error("[WebhookAsaas] Payload inválido:", JSON.stringify(validacao.error.flatten()));
    throw new ErroValidacaoDominio("Carga útil de webhook Asaas inválida.", "WEBHOOK_INVALIDO");
  }

  const payload = validacao.data;
  const eventoTipo = payload.event;
  const pagamento = payload.payment;
  const assinatura = payload.subscription;

  // Chave de idempotência única baseada no evento ou no status do pagamento
  const eventoId =
    payload.id ||
    `${eventoTipo}-${pagamento?.id || assinatura?.id || "desconhecido"}-${pagamento?.status || assinatura?.status || "sem-status"}`;

  const refEventoWebhook = bancoDados.collection("eventosWebhookAsaas").doc(eventoId);

  const docEventoExistente = await refEventoWebhook.get();
  if (docEventoExistente.exists) {
    return {
      processado: true,
      duplicado: true,
      eventoId,
      tipoEvento: eventoTipo,
    };
  }

  const agoraIso = new Date().toISOString();

  // Localizar a organização associada
  const organizacaoId =
    pagamento?.externalReference ||
    assinatura?.externalReference ||
    (await buscarOrganizacaoPorClienteOuAssinatura(
      bancoDados,
      pagamento?.customer || assinatura?.customer,
      pagamento?.subscription || assinatura?.id,
    ));

  if (!organizacaoId) {
    // Registra o evento para não reprocessar, mesmo sem organização vinculada
    await refEventoWebhook.set({
      id: eventoId,
      evento: eventoTipo,
      processado: false,
      motivoNaoProcessado: "ORGANIZACAO_NAO_ENCONTRADA",
      recebidoEmIso: agoraIso,
      payloadBruto,
    });

    return {
      processado: false,
      duplicado: false,
      eventoId,
      tipoEvento: eventoTipo,
    };
  }

  const refOrg = bancoDados.collection("organizacoes").doc(organizacaoId);
  const refAssinaturaGlobal = bancoDados.collection("assinaturas").doc(organizacaoId);
  const refCobrancaHistorico = pagamento
    ? bancoDados
        .collection("organizacoes")
        .doc(organizacaoId)
        .collection("cobrancasAsaas")
        .doc(pagamento.id)
    : null;

  let situacaoFinalCalculada: SituacaoResumoAssinatura | undefined;

  await bancoDados.runTransaction(async (transacao) => {
    const [docOrg, docAssinatura] = await Promise.all([
      transacao.get(refOrg),
      transacao.get(refAssinaturaGlobal),
    ]);

    if (!docOrg.exists) {
      return;
    }

    const organizacao = docOrg.data() as Organizacao;
    const dadosAssinatura = docAssinatura.exists
      ? (docAssinatura.data() as Partial<RegistroAssinaturaAsaas>)
      : null;

    const dataHoje = agoraIso.split("T")[0] ?? agoraIso;
    const vigenciaExistenteIso =
      dadosAssinatura?.vigenciaAteIso || organizacao.resumoDireitosPlano.vigenciaAteIso;
    const temVigenciaExistenteFutura = Boolean(
      vigenciaExistenteIso && vigenciaExistenteIso.slice(0, 10) >= dataHoje,
    );

    const pagamentoPertenceContratoPlano = Boolean(
      pagamento &&
        (pagamento.subscription ||
          (dadosAssinatura &&
            (pagamento.id === dadosAssinatura.cobrancaAsaasId ||
              pagamento.id === dadosAssinatura.cobrancaPendenteId ||
              (pagamento.installment &&
                (pagamento.installment === dadosAssinatura.parcelamentoAsaasId ||
                  pagamento.installment === dadosAssinatura.parcelamentoPendenteId))))),
    );

    const cicloAssinatura: CicloCobrancaPlano = dadosAssinatura?.cicloCobranca ?? "mensal";
    const mesesDoCiclo = obterMesesCoberturaCiclo(cicloAssinatura);
    const ehCobrancaAVistaLongoPrazo =
      !pagamento?.subscription &&
      !pagamento?.installment &&
      dadosAssinatura?.modalidadePagamento === "a_vista" &&
      mesesDoCiclo > 1;

    let novaSituacaoAssinatura = organizacao.resumoDireitosPlano.situacaoAssinatura;
    let proximaVigenciaAteIso = vigenciaExistenteIso;
    let ultimoContratoAtivadoId = dadosAssinatura?.ultimoContratoAtivadoId;

    if (pagamento) {
      const situacaoCobranca = pagamento.status as SituacaoCobrancaAsaas;
      const ehEstornoOuChargeback =
        situacaoCobranca === "REFUNDED" ||
        situacaoCobranca === "CHARGEBACK_REQUESTED" ||
        situacaoCobranca === "CHARGEBACK_DISPUTE";
      const ehPagamentoConfirmado =
        situacaoCobranca === "CONFIRMED" || situacaoCobranca === "RECEIVED";
      const ehFalhaOuExpiracaoFatura =
        situacaoCobranca === "OVERDUE" ||
        eventoTipo === "PAYMENT_DELETED" ||
        eventoTipo === "PAYMENT_REPROVED_BY_RISK_ANALYSIS" ||
        eventoTipo === "PAYMENT_CREDIT_CARD_CAPTURE_REFUSED";

      if (pagamentoPertenceContratoPlano) {
        if (ehEstornoOuChargeback) {
          // Estorno ou chargeback invalida imediatamente a vigência e revoga o acesso
          novaSituacaoAssinatura = situacaoCobranca === "REFUNDED" ? "cancelada" : "inadimplente";
          proximaVigenciaAteIso = undefined;
        } else if (ehPagamentoConfirmado) {
          novaSituacaoAssinatura = "ativa";

          // Para contratos semestrais/anuais (POST /payments), estende a vigência UMA única vez por contrato/parcelamento
          if (!pagamento.subscription) {
            const identificadorContrato = pagamento.installment || pagamento.id;
            if (ultimoContratoAtivadoId !== identificadorContrato) {
              const dataBaseVigencia =
                temVigenciaExistenteFutura && vigenciaExistenteIso
                  ? vigenciaExistenteIso.slice(0, 10)
                  : dataHoje;
              proximaVigenciaAteIso = adicionarMesesDataIso(dataBaseVigencia, mesesDoCiclo);
              ultimoContratoAtivadoId = identificadorContrato;
            }
          }
        } else if (situacaoCobranca === "PENDING" || situacaoCobranca === "AWAITING_RISK_ANALYSIS") {
          if (
            organizacao.resumoDireitosPlano.situacaoAssinatura === "ativa" ||
            dadosAssinatura?.situacaoInterna === "ativa"
          ) {
            novaSituacaoAssinatura = "ativa";
          } else if (dadosAssinatura?.situacaoInterna === "pendente_contratacao") {
            novaSituacaoAssinatura = "pendente_contratacao";
          } else if (
            organizacao.resumoDireitosPlano.situacaoAssinatura === "cancelada" ||
            organizacao.resumoDireitosPlano.situacaoAssinatura === "inadimplente" ||
            organizacao.resumoDireitosPlano.situacaoAssinatura === "suspensa"
          ) {
            novaSituacaoAssinatura = organizacao.resumoDireitosPlano.situacaoAssinatura;
          } else {
            novaSituacaoAssinatura = "pendente_contratacao";
          }
        } else if (
          ehFalhaOuExpiracaoFatura &&
          !pagamento.subscription &&
          temVigenciaExistenteFutura &&
          organizacao.resumoDireitosPlano.situacaoAssinatura === "ativa"
        ) {
          // Fatura de renovação antecipada não paga/recusada não derruba a vigência atual já paga
          novaSituacaoAssinatura = "ativa";
        } else {
          novaSituacaoAssinatura = mapearSituacaoCobrancaParaAssinatura(situacaoCobranca);
        }
        situacaoFinalCalculada = novaSituacaoAssinatura;
      }

      if (eventoTipo === "PAYMENT_DELETED") {
        if (refCobrancaHistorico) {
          transacao.delete(refCobrancaHistorico);
        }
      } else if (refCobrancaHistorico) {
        const valorLiquidoCentavos =
          typeof pagamento.netValue === "number" &&
          Number.isFinite(pagamento.netValue) &&
          pagamento.netValue > 0
            ? converterReaisParaCentavosInteiros(pagamento.netValue)
            : undefined;

        const registroCobranca: CobrancaHistoricoAsaas = {
          id: pagamento.id,
          organizacaoId,
          cobrancaAsaasId: pagamento.id,
          ...(pagamento.subscription ? { assinaturaAsaasId: pagamento.subscription } : {}),
          ...(pagamento.installment ? { parcelamentoAsaasId: pagamento.installment } : {}),
          ...(typeof pagamento.installmentNumber === "number"
            ? { numeroParcela: pagamento.installmentNumber }
            : {}),
          ...(pagamentoPertenceContratoPlano
            ? { mesesCobertura: ehCobrancaAVistaLongoPrazo ? mesesDoCiclo : 1 }
            : {}),
          valorCentavos: converterReaisParaCentavosInteiros(pagamento.value),
          ...(valorLiquidoCentavos !== undefined ? { valorLiquidoCentavos } : {}),
          formaPagamento: (pagamento.billingType as FormaPagamentoAsaas) || "UNDEFINED",
          situacao: situacaoCobranca,
          dataVencimentoIso: pagamento.dueDate,
          ...(pagamento.invoiceUrl ? { urlFaturaOuComprovante: pagamento.invoiceUrl } : {}),
          ...(pagamento.paymentDate ? { dataPagamentoIso: pagamento.paymentDate } : {}),
          criadoEmIso: agoraIso,
          atualizadoEmIso: agoraIso,
        };

        transacao.set(refCobrancaHistorico, registroCobranca, { merge: true });
      }
    } else if (eventoTipo === "SUBSCRIPTION_INACTIVATED") {
      novaSituacaoAssinatura = "suspensa";
      situacaoFinalCalculada = "suspensa";
    } else if (eventoTipo === "SUBSCRIPTION_DELETED") {
      novaSituacaoAssinatura = "cancelada";
      situacaoFinalCalculada = "cancelada";
    }

    let planoCodigo: CodigoPlanoAssinatura =
      (dadosAssinatura?.planoCodigo as CodigoPlanoAssinatura | undefined) ||
      organizacao.resumoDireitosPlano.planoCodigo;

    // Se a organização estava em avaliação inicial e recebemos pagamento de plano ou evento de assinatura:
    if (pagamentoPertenceContratoPlano || assinatura?.id) {
      if (planoCodigo === "avaliacao_inicial") {
        planoCodigo = "pro";
      }
    }

    const planoDefinicao = CATALOGO_PLANOS_FLUXO[planoCodigo] || CATALOGO_PLANOS_FLUXO.pro;

    const inadimplenteDesdeAtual = organizacao.resumoDireitosPlano.inadimplenteDesde;
    const manterInadimplenteDesde =
      novaSituacaoAssinatura === "inadimplente" ||
      novaSituacaoAssinatura === "em_carencia" ||
      novaSituacaoAssinatura === "suspensa";
    const proximoInadimplenteDesde = manterInadimplenteDesde
      ? inadimplenteDesdeAtual || agoraIso
      : undefined;

    const vigenciaAteIso =
      proximaVigenciaAteIso ||
      (pagamento?.subscription ? dadosAssinatura?.proximoVencimentoIso : undefined);

    const temVigenciaFutura = Boolean(
      vigenciaAteIso &&
        new Date(vigenciaAteIso).getTime() >= new Date(dataHoje).getTime(),
    );

    const permitePublicacao =
      novaSituacaoAssinatura === "ativa" ||
      novaSituacaoAssinatura === "em_carencia" ||
      (novaSituacaoAssinatura === "cancelada" && temVigenciaFutura);

    if (pagamentoPertenceContratoPlano || assinatura?.id || !pagamento) {
      const novoResumoDireitosPlano: ResumoDireitosPlano = {
        planoCodigo,
        situacaoAssinatura: novaSituacaoAssinatura,
        origemAssinatura: "gateway",
        limiteProfissionaisAtivos: planoDefinicao.limiteProfissionaisAtivos,
        limiteEnviosEmailMensal: planoDefinicao.limiteEnviosEmailMensal,
        permitePublicacaoPublica: permitePublicacao,
        ...(proximoInadimplenteDesde ? { inadimplenteDesde: proximoInadimplenteDesde } : {}),
        ...(vigenciaAteIso ? { vigenciaAteIso } : {}),
      };

      transacao.update(refOrg, {
        resumoDireitosPlano: novoResumoDireitosPlano,
        atualizadoEmIso: agoraIso,
      });
    }

    if (pagamento && pagamentoPertenceContratoPlano) {
      const valorEventoCentavos = converterReaisParaCentavosInteiros(pagamento.value);
      const valorLiquidoEvento =
        typeof pagamento.netValue === "number" &&
        Number.isFinite(pagamento.netValue) &&
        pagamento.netValue > 0
          ? converterReaisParaCentavosInteiros(pagamento.netValue)
          : undefined;
      const pagamentoLiquidado =
        pagamento.status === "RECEIVED" || pagamento.status === "CONFIRMED";
      const valorLiquidoExistente =
        typeof dadosAssinatura?.valorLiquidoMensalCentavos === "number" &&
        Number.isFinite(dadosAssinatura.valorLiquidoMensalCentavos) &&
        dadosAssinatura.valorLiquidoMensalCentavos > 0
          ? dadosAssinatura.valorLiquidoMensalCentavos
          : undefined;

      // Normaliza o valor líquido mensal equivalente (divide por mesesDoCiclo apenas no pagamento à vista longo prazo)
      const valorLiquidoMensalEvento =
        valorLiquidoEvento !== undefined
          ? ehCobrancaAVistaLongoPrazo
            ? Math.round(valorLiquidoEvento / mesesDoCiclo)
            : valorLiquidoEvento
          : undefined;

      const valorLiquidoMensalCentavos =
        valorLiquidoMensalEvento !== undefined &&
        (pagamentoLiquidado || valorLiquidoExistente === undefined)
          ? valorLiquidoMensalEvento
          : valorLiquidoExistente;

      const valorMensalCalculado = pagamento.subscription
        ? valorEventoCentavos > 0
          ? valorEventoCentavos
          : (dadosAssinatura?.valorMensalCentavos ?? 0)
        : (dadosAssinatura?.valorMensalCentavos ??
          (ehCobrancaAVistaLongoPrazo
            ? Math.round(valorEventoCentavos / mesesDoCiclo)
            : valorEventoCentavos));

      const registroAssinaturaParaSalvar: Record<string, unknown> = {
        id: organizacaoId,
        organizacaoId,
        ...(pagamento.subscription ? { assinaturaAsaasId: pagamento.subscription } : {}),
        ...(pagamento.installment ? { parcelamentoAsaasId: pagamento.installment } : {}),
        cobrancaAsaasId: pagamento.id,
        planoCodigo,
        cicloCobranca: cicloAssinatura,
        ...(dadosAssinatura?.modalidadePagamento
          ? { modalidadePagamento: dadosAssinatura.modalidadePagamento }
          : pagamento.subscription
            ? { modalidadePagamento: "recorrente" }
            : {}),
        valorMensalCentavos: valorMensalCalculado,
        ...(valorLiquidoMensalCentavos !== undefined ? { valorLiquidoMensalCentavos } : {}),
        situacaoAsaas: pagamentoLiquidado ? "ACTIVE" : pagamento.status,
        situacaoInterna: novaSituacaoAssinatura,
        contratouImplantacaoAssistida: dadosAssinatura?.contratouImplantacaoAssistida ?? false,
        ...(ultimoContratoAtivadoId ? { ultimoContratoAtivadoId } : {}),
        ...(vigenciaAteIso
          ? { vigenciaAteIso }
          : { vigenciaAteIso: FieldValue.delete() }),
        ...(pagamentoLiquidado
          ? {
              cobrancaPendenteId: FieldValue.delete(),
              parcelamentoPendenteId: FieldValue.delete(),
            }
          : {}),
        ...(pagamento.dueDate ? { proximoVencimentoIso: pagamento.dueDate } : {}),
        ...(pagamento.invoiceUrl ? { urlFaturaOuCheckout: pagamento.invoiceUrl } : {}),
        criadoEmIso: dadosAssinatura?.criadoEmIso ?? agoraIso,
        atualizadoEmIso: agoraIso,
      };
      transacao.set(refAssinaturaGlobal, registroAssinaturaParaSalvar, { merge: true });
    } else if (assinatura?.id) {
      const valorCentavos = converterReaisParaCentavosInteiros(assinatura.value);
      const valorAnteriorCentavos =
        typeof dadosAssinatura?.valorMensalCentavos === "number"
          ? dadosAssinatura.valorMensalCentavos
          : 0;
      const valorAlterado = valorCentavos > 0 && valorCentavos !== valorAnteriorCentavos;

      const registroAssinaturaParaSalvar = {
        id: organizacaoId,
        organizacaoId,
        assinaturaAsaasId: assinatura.id,
        planoCodigo,
        valorMensalCentavos: valorCentavos > 0 ? valorCentavos : valorAnteriorCentavos,
        ...(valorAlterado ? { valorLiquidoMensalCentavos: FieldValue.delete() } : {}),
        situacaoAsaas: assinatura.status,
        situacaoInterna: novaSituacaoAssinatura,
        contratouImplantacaoAssistida: dadosAssinatura?.contratouImplantacaoAssistida ?? false,
        ...(assinatura.nextDueDate ? { proximoVencimentoIso: assinatura.nextDueDate } : {}),
        criadoEmIso: dadosAssinatura?.criadoEmIso ?? agoraIso,
        atualizadoEmIso: agoraIso,
      };
      transacao.set(refAssinaturaGlobal, registroAssinaturaParaSalvar, { merge: true });
    } else if (docAssinatura.exists) {
      transacao.update(refAssinaturaGlobal, {
        situacaoInterna: novaSituacaoAssinatura,
        atualizadoEmIso: agoraIso,
      });
    }

    // Grava o evento na coleção de controle de idempotência
    transacao.set(refEventoWebhook, {
      id: eventoId,
      evento: eventoTipo,
      organizacaoId,
      processado: true,
      recebidoEmIso: agoraIso,
      payloadBruto,
    });
  });

  return {
    processado: true,
    duplicado: false,
    eventoId,
    tipoEvento: eventoTipo,
    organizacaoId,
    ...(situacaoFinalCalculada ? { situacaoAssinaturaAtualizada: situacaoFinalCalculada } : {}),
  };
}

async function buscarOrganizacaoPorClienteOuAssinatura(
  bancoDados: Firestore,
  clienteId?: string,
  assinaturaId?: string,
): Promise<string | undefined> {
  if (assinaturaId) {
    const snapAssinatura = await bancoDados
      .collection("assinaturas")
      .where("assinaturaAsaasId", "==", assinaturaId)
      .limit(1)
      .get();

    if (!snapAssinatura.empty) {
      return snapAssinatura.docs[0]?.data().organizacaoId as string;
    }
  }

  if (clienteId) {
    const snapCliente = await bancoDados
      .collection("clientesAsaas")
      .where("clienteAsaasId", "==", clienteId)
      .limit(1)
      .get();

    if (!snapCliente.empty) {
      return snapCliente.docs[0]?.data().organizacaoId as string;
    }
  }

  return undefined;
}
