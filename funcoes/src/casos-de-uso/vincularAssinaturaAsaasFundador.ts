import type { Firestore } from "firebase-admin/firestore";
import {
  converterReaisParaCentavosInteiros,
  type RegistroAssinaturaAsaas,
} from "../../../src/dominio/assinaturas/tiposAssinaturaAsaas";

type CicloCobrancaAssinatura = NonNullable<RegistroAssinaturaAsaas["cicloCobranca"]>;
type ModalidadePagamentoAssinatura = NonNullable<RegistroAssinaturaAsaas["modalidadePagamento"]>;
import type { CodigoPlanoAssinatura } from "../../../src/dominio/entidades/autenticacaoEOrganizacao";
import type { PortaProvedorAsaas } from "../asaas/adaptadorAsaasCliente";

export interface EntradaVincularAssinaturaAsaasFundador {
  readonly organizacaoId: string;
  readonly assinaturaAsaasId: string;
  readonly planoCodigo?: CodigoPlanoAssinatura;
}

export interface ResultadoVincularAssinaturaAsaasFundador {
  readonly organizacaoId: string;
  readonly assinaturaAsaasId: string;
  readonly clienteAsaasId: string;
  readonly valorMensalCentavos: number;
  readonly cicloCobranca: CicloCobrancaAssinatura;
}

function mapearCicloAsaas(ciclo: string): CicloCobrancaAssinatura {
  switch (ciclo.toUpperCase()) {
    case "SEMIANNUALLY":
      return "semestral";
    case "YEARLY":
      return "anual";
    default:
      return "mensal";
  }
}

export async function vincularAssinaturaAsaasFundador(
  dependencias: {
    readonly bancoDadosAdmin: Firestore;
    readonly provedorAsaas: PortaProvedorAsaas;
  },
  fundadorUid: string,
  entrada: EntradaVincularAssinaturaAsaasFundador,
): Promise<ResultadoVincularAssinaturaAsaasFundador> {
  const organizacaoId = entrada.organizacaoId.trim();
  const assinaturaAsaasId = entrada.assinaturaAsaasId.trim();

  if (!organizacaoId) {
    throw new Error("Identificador da organização é obrigatório.");
  }
  if (!assinaturaAsaasId) {
    throw new Error("Identificador da assinatura no Asaas é obrigatório.");
  }

  const refOrg = dependencias.bancoDadosAdmin.collection("organizacoes").doc(organizacaoId);
  const snapOrg = await refOrg.get();
  if (!snapOrg.exists) {
    throw new Error("Organização não encontrada.");
  }

  const dadosAssinatura = await dependencias.provedorAsaas.obterAssinatura(assinaturaAsaasId);
  const valorTotalCentavos = converterReaisParaCentavosInteiros(dadosAssinatura.valorReais);
  if (valorTotalCentavos <= 0) {
    throw new Error("A assinatura informada no Asaas possui valor inválido ou zerado.");
  }

  const cicloCobranca = mapearCicloAsaas(dadosAssinatura.ciclo);
  const divisorMensal = cicloCobranca === "anual" ? 12 : cicloCobranca === "semestral" ? 6 : 1;
  const valorMensalCentavos = Math.round(valorTotalCentavos / divisorMensal);
  const modalidadePagamento: ModalidadePagamentoAssinatura = "recorrente";

  const agoraIso = new Date().toISOString();
  const refAssinatura = dependencias.bancoDadosAdmin.collection("assinaturas").doc(organizacaoId);
  const snapAssinatura = await refAssinatura.get();

  const dadosOrg = snapOrg.data() as Record<string, unknown> | undefined;
  const planoCodigoEfetivo =
    entrada.planoCodigo ??
    (typeof dadosOrg?.planoCodigo === "string"
      ? (dadosOrg.planoCodigo as CodigoPlanoAssinatura)
      : "basico");

  const lote = dependencias.bancoDadosAdmin.batch();

  lote.set(
    refAssinatura,
    {
      organizacaoId,
      planoCodigo: planoCodigoEfetivo,
      situacaoInterna: "ativa",
      origemAssinatura: "gateway",
      assinaturaAsaasId: dadosAssinatura.assinaturaAsaasId,
      clienteAsaasId: dadosAssinatura.clienteAsaasId,
      valorMensalCentavos,
      ...(cicloCobranca !== "mensal" ? { valorTotalCicloCentavos: valorTotalCentavos } : {}),
      cicloCobranca,
      modalidadePagamento,
      ...(dadosAssinatura.proximoVencimento
        ? { proximoVencimentoIso: dadosAssinatura.proximoVencimento }
        : {}),
      ...(snapAssinatura.exists ? {} : { criadoEmIso: agoraIso }),
      atualizadoEmIso: agoraIso,
    },
    { merge: true },
  );

  lote.set(
    refOrg,
    {
      situacao: "ativa",
      situacaoAssinatura: "ativa",
      origemAssinatura: "gateway",
      ...(entrada.planoCodigo ? { planoCodigo: entrada.planoCodigo } : {}),
      atualizadoEmIso: agoraIso,
    },
    { merge: true },
  );

  const refAuditoria = dependencias.bancoDadosAdmin.collection("registrosAuditoria").doc();
  lote.set(refAuditoria, {
    organizacaoId,
    atorUid: fundadorUid,
    acao: "fundador_vinculou_assinatura_asaas",
    entidade: "assinatura",
    entidadeId: organizacaoId,
    detalhes: {
      assinaturaAsaasId: dadosAssinatura.assinaturaAsaasId,
      clienteAsaasId: dadosAssinatura.clienteAsaasId,
      valorMensalCentavos,
      cicloCobranca,
      planoCodigo: planoCodigoEfetivo,
    },
    criadoEmIso: agoraIso,
  });

  await lote.commit();

  return {
    organizacaoId,
    assinaturaAsaasId: dadosAssinatura.assinaturaAsaasId,
    clienteAsaasId: dadosAssinatura.clienteAsaasId,
    valorMensalCentavos,
    cicloCobranca,
  };
}
