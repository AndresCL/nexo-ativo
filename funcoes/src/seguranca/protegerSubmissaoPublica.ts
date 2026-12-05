import { HttpsError, type CallableRequest } from "firebase-functions/v2/https";
import type { Firestore } from "firebase-admin/firestore";
import { esquemaSubmissaoPublicaSolicitacao } from "../../../src/validacoes/esquemaSolicitacaoComercial";
import { esquemaSubmissaoAgendamentoVisitante } from "../../../src/validacoes/esquemasAgenda";
import { ehEtapaDadosRetorno } from "../../../src/dominio/microfluxos/composicaoEtapaLivre";
import type { DefinicaoMicrofluxo } from "../../../src/dominio/microfluxos/tiposMicrofluxo";
import {
  identificarOrigemSubmissao,
  limitarSubmissoes,
} from "../../../src/infraestrutura/notificacoes/protecaoAbusoServidor";

function extrairIpObservado(req: Pick<CallableRequest, "rawRequest">): string {
  const ip = req.rawRequest.ip || req.rawRequest.socket?.remoteAddress || "";
  if (
    !ip &&
    process.env.FUNCTIONS_EMULATOR === "true" &&
    process.env.PERMITIR_IP_LOCAL_EMULADOR === "true"
  ) {
    return "127.0.0.1";
  }
  return ip;
}

/** Mesmas cotas de submissão dos formulários; não exige App Check. */
export async function protegerSubmissaoAgendamento(
  banco: Firestore,
  req: Pick<CallableRequest, "data" | "rawRequest">,
  segredoOrigem: string,
) {
  if (req.rawRequest.rawBody.length > 65_536)
    throw new HttpsError("invalid-argument", "O agendamento excede o tamanho permitido.");
  const dados = esquemaSubmissaoAgendamentoVisitante.parse(req.data);
  if (
    [dados.organizacaoId, dados.microfluxoId, dados.chaveIdempotencia].some((id) =>
      id?.includes("/"),
    )
  )
    throw new HttpsError("invalid-argument", "Identificador de agendamento inválido.");
  const origem = identificarOrigemSubmissao(extrairIpObservado(req), segredoOrigem);
  if (!(await limitarSubmissoes(banco, dados.organizacaoId, origem)))
    throw new HttpsError(
      "resource-exhausted",
      "Muitos agendamentos em pouco tempo. Aguarde antes de tentar novamente.",
    );
}

export async function protegerSubmissaoPublica(
  banco: Firestore,
  req: Pick<CallableRequest, "data" | "rawRequest">,
  segredoOrigem: string,
) {
  if (req.rawRequest.rawBody.length > 65_536)
    throw new HttpsError("invalid-argument", "O formulário excede o tamanho permitido.");
  const dados = esquemaSubmissaoPublicaSolicitacao.parse(req.data);
  const origem = identificarOrigemSubmissao(extrairIpObservado(req), segredoOrigem);
  if (!(await limitarSubmissoes(banco, dados.organizacaoId, origem)))
    throw new HttpsError(
      "resource-exhausted",
      "Muitas solicitações em pouco tempo. Aguarde antes de tentar novamente.",
    );
  const pagina = banco.collection("paginasPublicadas").doc(dados.organizacaoId);
  const [publicada, microfluxo] = await Promise.all([
    pagina.get(),
    pagina.collection("microfluxosPublicados").doc(dados.microfluxoId).get(),
  ]);
  if (
    publicada.data()?.publicado !== true ||
    publicada.data()?.paginaAtiva !== true ||
    publicada.data()?.identificadorPublico !== dados.identificadorPublicoOrganizacao ||
    microfluxo.data()?.ativo !== true
  )
    throw new HttpsError(
      "failed-precondition",
      "Este formulário não está disponível para receber solicitações.",
    );
  const etapas = (microfluxo.data() as DefinicaoMicrofluxo | undefined)?.etapas;
  if (!Array.isArray(etapas) || !etapas.some(ehEtapaDadosRetorno))
    throw new HttpsError(
      "failed-precondition",
      "Este formulário não possui a etapa Dados para retorno para registrar solicitações.",
    );
}
