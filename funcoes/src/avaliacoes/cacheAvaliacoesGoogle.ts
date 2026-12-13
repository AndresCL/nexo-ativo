import type { Firestore } from "firebase-admin/firestore";
import type { PortaProvedorAvaliacoesGoogle } from "../../../src/aplicacao/portas/portasAvaliacoesGoogle";
import type { ResumoAvaliacoesGoogle } from "../../../src/dominio/entidades/avaliacoesGoogle";
import { reservarConsultaAvaliacoesGoogle } from "./limitadorConsultasAvaliacoesGoogle";

export const TTL_CACHE_AVALIACOES_GOOGLE_MS = 7 * 24 * 60 * 60 * 1000;

interface RegistroCacheAvaliacoes {
  readonly atualizadoEmMs: number;
  readonly dados: ResumoAvaliacoesGoogle;
}

export async function consultarAvaliacoesGoogleComCache(
  bancoDados: Firestore,
  organizacaoId: string,
  identificadorLocal: string,
  provedor: PortaProvedorAvaliacoesGoogle,
  reservarConsulta = reservarConsultaAvaliacoesGoogle,
  agora = new Date(),
  ttlMs = TTL_CACHE_AVALIACOES_GOOGLE_MS,
): Promise<ResumoAvaliacoesGoogle> {
  const referencia = bancoDados
    .collection("cacheAvaliacoesGoogle")
    .doc(encodeURIComponent(identificadorLocal));

  const instantaneo = await referencia.get();
  const registro = instantaneo.data() as RegistroCacheAvaliacoes | undefined;
  const agoraMs = agora.getTime();

  if (
    registro &&
    typeof registro.atualizadoEmMs === "number" &&
    agoraMs - registro.atualizadoEmMs < ttlMs &&
    registro.dados?.identificadorLocal === identificadorLocal
  ) {
    return registro.dados;
  }

  await reservarConsulta(bancoDados, organizacaoId, agora);
  const dados = await provedor.consultarAvaliacoes(identificadorLocal);

  await referencia.set({
    atualizadoEmMs: agoraMs,
    dados,
  });

  return dados;
}

