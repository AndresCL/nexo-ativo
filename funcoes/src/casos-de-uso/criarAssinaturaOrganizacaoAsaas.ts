import type { Firestore } from "firebase-admin/firestore";
import {
  CATALOGO_PLANOS_FLUXO,
  obterOfertaComercialPlano,
  podeRenovarContratoAtual,
  type CobrancaHistoricoAsaas,
  type RegistroAssinaturaAsaas,
  type RegistroClienteAsaas,
} from "../../../src/dominio/assinaturas/tiposAssinaturaAsaas";
import type {
  MembroOrganizacao,
  Organizacao,
  UsuarioAutenticado,
} from "../../../src/dominio/entidades/autenticacaoEOrganizacao";
import { ErroValidacaoDominio } from "../../../src/dominio/erros/errosDominio";
import { exigirPermissaoOrganizacao } from "../../../src/dominio/permissoes/autorizadorOrganizacao";
import { esquemaSolicitacaoCriarAssinatura } from "../../../src/validacoes/esquemasAssinaturaAsaas";
import { criarProvedorAsaasPadrao, type PortaProvedorAsaas } from "../asaas/adaptadorAsaasCliente";

export interface ResultadoCriarAssinatura {
  readonly assinaturaId: string;
  readonly urlCheckoutOuFatura?: string;
  readonly urlFaturaImplantacao?: string;
  readonly situacao: string;
}

export async function executarCriacaoAssinaturaAsaas(
  bancoDados: Firestore,
  usuario: UsuarioAutenticado,
  entradaBruta: unknown,
  provedorAsaas: PortaProvedorAsaas = criarProvedorAsaasPadrao(),
): Promise<ResultadoCriarAssinatura> {
  const validacao = esquemaSolicitacaoCriarAssinatura.safeParse(entradaBruta);
  if (!validacao.success) {
    const mensagem =
      validacao.error.issues[0]?.message ??
      "Os dados informados para contratação da assinatura são inválidos.";
    throw new ErroValidacaoDominio(mensagem, "DADOS_ASSINATURA_INVALIDOS");
  }

  const {
    organizacaoId,
    planoCodigo,
    cicloCobranca,
    modalidadePagamento,
    quantidadeParcelas: quantidadeParcelasSolicitadas,
    contratarImplantacaoAssistida,
    dadosFiscais,
  } = validacao.data;

  const refOrg = bancoDados.collection("organizacoes").doc(organizacaoId);
  const refMembro = refOrg.collection("membros").doc(usuario.uid);
  const refAssinaturaGlobal = bancoDados.collection("assinaturas").doc(organizacaoId);
  const refClienteGlobal = bancoDados.collection("clientesAsaas").doc(organizacaoId);

  const [docOrg, docMembro, docAssinaturaAtual] = await Promise.all([
    refOrg.get(),
    refMembro.get(),
    refAssinaturaGlobal.get(),
  ]);

  if (!docOrg.exists) {
    throw new ErroValidacaoDominio(
      "Organização informada não encontrada.",
      "ORGANIZACAO_INEXISTENTE",
    );
  }

  const organizacao = docOrg.data() as Organizacao;
  const membro = docMembro.exists ? (docMembro.data() as MembroOrganizacao) : null;
  const assinaturaAtual = docAssinaturaAtual.exists
    ? (docAssinaturaAtual.data() as RegistroAssinaturaAsaas)
    : null;

  exigirPermissaoOrganizacao(usuario, organizacao, membro, "gerenciar_assinatura");

  const definicaoPlano = CATALOGO_PLANOS_FLUXO[planoCodigo];
  const oferta = obterOfertaComercialPlano(planoCodigo, cicloCobranca, modalidadePagamento);
  if (!definicaoPlano || !oferta) {
    throw new ErroValidacaoDominio("Plano ou oferta selecionada inválida.", "PLANO_INVALIDO");
  }

  const agora = new Date();
  const agoraIso = agora.toISOString();
  const dataHojeIso = agoraIso.slice(0, 10);

  const ehRenovacaoAntecipada =
    (organizacao.resumoDireitosPlano.situacaoAssinatura === "ativa" ||
      organizacao.resumoDireitosPlano.situacaoAssinatura === "em_carencia") &&
    organizacao.resumoDireitosPlano.origemAssinatura === "gateway" &&
    podeRenovarContratoAtual(
      assinaturaAtual,
      organizacao.resumoDireitosPlano.vigenciaAteIso,
      agora,
    );

  // Se a organização já possui assinatura pagante ativa e fora da janela de renovação, bloqueia duplicação.
  if (
    organizacao.resumoDireitosPlano.situacaoAssinatura === "ativa" &&
    organizacao.resumoDireitosPlano.origemAssinatura !== "cortesia" &&
    !ehRenovacaoAntecipada
  ) {
    throw new ErroValidacaoDominio(
      "A organização já possui uma assinatura ativa e regular.",
      "ASSINATURA_JA_ATIVA",
    );
  }

  // Se a organização está cancelada, mas ainda possui período de vigência restante já pago
  // fora da janela de renovação, impede criar cobrança antecipada desnecessária.
  const vigenciaAtualIso = organizacao.resumoDireitosPlano.vigenciaAteIso;
  if (
    organizacao.resumoDireitosPlano.situacaoAssinatura === "cancelada" &&
    vigenciaAtualIso &&
    vigenciaAtualIso.slice(0, 10) >= dataHojeIso &&
    !podeRenovarContratoAtual(assinaturaAtual, vigenciaAtualIso, agora)
  ) {
    throw new ErroValidacaoDominio(
      `A organização já possui acesso ativo garantido até ${vigenciaAtualIso.slice(0, 10)}. Não é necessário contratar um novo plano até próximo ao término do ciclo.`,
      "VIGENCIA_PAGA_ATIVA",
    );
  }

  // Remove cobrança/parcelamento PENDING anterior para evitar faturas duplicadas no Asaas
  if (assinaturaAtual?.parcelamentoPendenteId) {
    await provedorAsaas.removerParcelamento(assinaturaAtual.parcelamentoPendenteId);
  } else if (assinaturaAtual?.cobrancaPendenteId) {
    await provedorAsaas.removerCobranca(assinaturaAtual.cobrancaPendenteId);
  }

  // Obter ou criar o cliente no Asaas
  const clienteAsaasId = await provedorAsaas.obterOuCriarCliente({
    organizacaoId,
    dadosFiscais,
  });

  const rotuloCiclo = oferta.ciclo === "anual" ? "Anual" : "Semestral";
  const formaPagamentoCobranca = oferta.modalidade === "a_vista" ? "PIX" : "CREDIT_CARD";
  const parcelasEfetivas =
    oferta.modalidade === "a_vista"
      ? 1
      : Math.min(
          Math.max(1, quantidadeParcelasSolicitadas ?? oferta.quantidadeParcelas),
          oferta.mesesCobertura,
        );
  const valorParcelaEfetivoCentavos = Math.round(oferta.valorTotalCentavos / parcelasEfetivas);
  const rotuloModalidade =
    oferta.modalidade === "a_vista"
      ? "à vista no Pix"
      : parcelasEfetivas === 1
        ? "1x no cartão"
        : `${parcelasEfetivas}x no cartão`;

  const resultadoCobranca = await provedorAsaas.criarCobrancaCartao({
    organizacaoId,
    clienteAsaasId,
    valorTotalReais: oferta.valorTotalCentavos / 100,
    quantidadeParcelas: parcelasEfetivas,
    formaPagamento: formaPagamentoCobranca,
    descricao: `Plano ${definicaoPlano.nome} ${rotuloCiclo} (${rotuloModalidade}) — Nexo Ativo`,
  });

  let urlFaturaImplantacao: string | undefined;
  if (contratarImplantacaoAssistida && definicaoPlano.valorImplantacaoAssistidaCentavos) {
    const resultadoImplantacao = await provedorAsaas.criarCobrancaAvulsaImplantacao({
      organizacaoId,
      clienteAsaasId,
      valorReais: definicaoPlano.valorImplantacaoAssistidaCentavos / 100,
      descricao: `Serviço de Implantação Assistida Fluxo — ${definicaoPlano.nome}`,
    });
    urlFaturaImplantacao = resultadoImplantacao.urlFaturaOuCheckout;
  }

  const identificadorContrato =
    resultadoCobranca.parcelamentoAsaasId ?? resultadoCobranca.cobrancaAsaasId;

  await bancoDados.runTransaction(async (transacao) => {
    const registroCliente: RegistroClienteAsaas = {
      id: organizacaoId,
      organizacaoId,
      clienteAsaasId,
      cpfOuCnpj: dadosFiscais.cpfOuCnpj,
      criadoEmIso: agoraIso,
      atualizadoEmIso: agoraIso,
    };

    const registroAssinatura: RegistroAssinaturaAsaas = {
      id: organizacaoId,
      organizacaoId,
      cobrancaAsaasId: resultadoCobranca.cobrancaAsaasId,
      ...(resultadoCobranca.parcelamentoAsaasId
        ? { parcelamentoAsaasId: resultadoCobranca.parcelamentoAsaasId }
        : {}),
      cobrancaPendenteId: resultadoCobranca.cobrancaAsaasId,
      ...(resultadoCobranca.parcelamentoAsaasId
        ? { parcelamentoPendenteId: resultadoCobranca.parcelamentoAsaasId }
        : {}),
      ...(assinaturaAtual?.ultimoContratoAtivadoId
        ? { ultimoContratoAtivadoId: assinaturaAtual.ultimoContratoAtivadoId }
        : {}),
      planoCodigo,
      cicloCobranca: oferta.ciclo,
      modalidadePagamento: oferta.modalidade,
      quantidadeParcelas: parcelasEfetivas,
      valorTotalCicloCentavos: oferta.valorTotalCentavos,
      valorMensalCentavos: oferta.valorMensalEquivalenteCentavos,
      situacaoAsaas: resultadoCobranca.situacao,
      situacaoInterna: ehRenovacaoAntecipada
        ? organizacao.resumoDireitosPlano.situacaoAssinatura
        : "pendente_contratacao",
      ...(resultadoCobranca.urlFaturaOuCheckout
        ? { urlFaturaOuCheckout: resultadoCobranca.urlFaturaOuCheckout }
        : {}),
      contratouImplantacaoAssistida: contratarImplantacaoAssistida,
      ...(definicaoPlano.valorImplantacaoAssistidaCentavos
        ? { valorImplantacaoCentavos: definicaoPlano.valorImplantacaoAssistidaCentavos }
        : {}),
      ...(resultadoCobranca.dataVencimento
        ? { proximoVencimentoIso: resultadoCobranca.dataVencimento }
        : {}),
      ...(assinaturaAtual?.vigenciaAteIso ? { vigenciaAteIso: assinaturaAtual.vigenciaAteIso } : {}),
      criadoEmIso: assinaturaAtual?.criadoEmIso ?? agoraIso,
      atualizadoEmIso: agoraIso,
    };

    transacao.set(refClienteGlobal, registroCliente, { merge: true });
    transacao.set(refAssinaturaGlobal, registroAssinatura, { merge: true });

    // Na renovação antecipada, preserva a situação ativa e a vitrine no ar até a confirmação do pagamento.
    if (!ehRenovacaoAntecipada) {
      transacao.update(refOrg, {
        "resumoDireitosPlano.planoCodigo": planoCodigo,
        "resumoDireitosPlano.situacaoAssinatura": "pendente_contratacao",
        "resumoDireitosPlano.origemAssinatura": "gateway",
        "resumoDireitosPlano.limiteProfissionaisAtivos": definicaoPlano.limiteProfissionaisAtivos,
        "resumoDireitosPlano.limiteEnviosEmailMensal": definicaoPlano.limiteEnviosEmailMensal,
        "resumoDireitosPlano.permitePublicacaoPublica": false,
        atualizadoEmIso: agoraIso,
      });
    }

    const refCobrancaInicial = refOrg
      .collection("cobrancasAsaas")
      .doc(resultadoCobranca.cobrancaAsaasId);
    const cobrancaParaSalvar: CobrancaHistoricoAsaas = {
      id: resultadoCobranca.cobrancaAsaasId,
      organizacaoId,
      cobrancaAsaasId: resultadoCobranca.cobrancaAsaasId,
      ...(resultadoCobranca.parcelamentoAsaasId
        ? { parcelamentoAsaasId: resultadoCobranca.parcelamentoAsaasId }
        : {}),
      numeroParcela: 1,
      mesesCobertura: parcelasEfetivas === 1 ? oferta.mesesCobertura : 1,
      valorCentavos: valorParcelaEfetivoCentavos,
      formaPagamento: formaPagamentoCobranca,
      situacao: "PENDING",
      dataVencimentoIso: resultadoCobranca.dataVencimento ?? dataHojeIso,
      ...(resultadoCobranca.urlFaturaOuCheckout
        ? { urlFaturaOuComprovante: resultadoCobranca.urlFaturaOuCheckout }
        : {}),
      criadoEmIso: agoraIso,
      atualizadoEmIso: agoraIso,
    };
    transacao.set(refCobrancaInicial, cobrancaParaSalvar, { merge: true });
  });

  return {
    assinaturaId: identificadorContrato,
    urlCheckoutOuFatura: resultadoCobranca.urlFaturaOuCheckout,
    ...(urlFaturaImplantacao ? { urlFaturaImplantacao } : {}),
    situacao: resultadoCobranca.situacao,
  };
}
