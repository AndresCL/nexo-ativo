import { getApps, initializeApp } from "firebase-admin/app";
import { getFirestore, type Firestore } from "firebase-admin/firestore";
import { setGlobalOptions } from "firebase-functions/v2";
import { HttpsError, onCall } from "firebase-functions/v2/https";
import { ErroDominio } from "../../src/dominio/erros/errosDominio";
import { ehUserAgentBot } from "./analytics/filtroBotsTelemetria";
import { executarRegistroEventoAgregadoAnonimo } from "./analytics/registrarEventoAgregadoAnonimo";
import {
  extrairIpConfiavelRequisicao,
  mmdbDisponivelNoDisco,
  resolvedorGeoIpMmdbPadrao,
} from "./analytics/resolvedorGeoIpMmdb";

setGlobalOptions({
  region: "southamerica-east1",
  maxInstances: 10,
});

let bancoDadosCache: Firestore | undefined;

function obterFirestoreTelemetria(): Firestore {
  const app = getApps()[0] ?? initializeApp();
  if (!bancoDadosCache) {
    bancoDadosCache = getFirestore(app);
    try {
      bancoDadosCache.settings({ ignoreUndefinedProperties: true });
    } catch {
      // Ignora caso já tenha sido configurado
    }
  }
  return bancoDadosCache;
}

export const registrarEventoAnonimo = onCall(
  {
    memory: "512MiB",
    concurrency: 80,
    minInstances: 0,
    maxInstances: 10,
  },
  async (requisicao) => {
    try {
      if (ehUserAgentBot(requisicao.rawRequest.headers["user-agent"])) {
        return {
          registrado: false,
          dataIso: new Date().toISOString().split("T")[0]!,
        };
      }

      const bancoDados = obterFirestoreTelemetria();
      const ipCliente = extrairIpConfiavelRequisicao(requisicao.rawRequest);

      return await executarRegistroEventoAgregadoAnonimo(bancoDados, requisicao.data, {
        ipCliente,
        resolvedorGeoIp: resolvedorGeoIpMmdbPadrao,
        temMmdb: mmdbDisponivelNoDisco(),
      });
    } catch (erro) {
      if (erro instanceof ErroDominio) {
        throw new HttpsError("invalid-argument", erro.message);
      }
      throw new HttpsError("internal", "Não foi possível registrar o evento de telemetria.");
    }
  },
);

