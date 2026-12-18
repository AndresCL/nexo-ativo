import fs from "node:fs";
import path from "node:path";
import { isIP } from "node:net";
import mmdb, { type CityResponse, type Reader } from "mmdb-lib";
import type {
  LocalizacaoGeograficaAproximada,
  ResolvedorGeolocalizacaoIp,
} from "../../../src/dominio/analytics/tiposMetricasGeograficas";

const CAMINHO_MMDB_PADRAO = path.resolve(__dirname, "../dados/dbip-city-lite.mmdb");

function ehIpPrivadoOuLoopback(ip: string): boolean {
  if (ip === "::1" || ip === "127.0.0.1" || ip === "::ffff:127.0.0.1") {
    return true;
  }
  const limpo = ip.startsWith("::ffff:") ? ip.slice(7) : ip;
  if (limpo.startsWith("10.") || limpo.startsWith("192.168.")) {
    return true;
  }
  if (limpo.startsWith("172.")) {
    const segundoOcteto = Number(limpo.split(".")[1]);
    if (segundoOcteto >= 16 && segundoOcteto <= 31) {
      return true;
    }
  }
  if (limpo.toLowerCase().startsWith("fc") || limpo.toLowerCase().startsWith("fd") || limpo.toLowerCase().startsWith("fe80:")) {
    return true;
  }
  return false;
}

/**
 * Extrai o IP confiável da requisição sem confiar em cabeçalhos
 * `x-forwarded-for` arbitrários enviados pelo cliente.
 */
export function extrairIpConfiavelRequisicao(req: {
  ip?: string;
  socket?: { remoteAddress?: string | undefined };
}): string | null {
  const candidato = (req.ip || req.socket?.remoteAddress || "").trim();
  if (!candidato || isIP(candidato) === 0 || ehIpPrivadoOuLoopback(candidato)) {
    return null;
  }
  return candidato;
}

export class ResolvedorGeoIpMmdb implements ResolvedorGeolocalizacaoIp {
  private readonly caminhoArquivo: string;
  private promessaLeitor: Promise<Reader<CityResponse> | null> | null = null;

  public constructor(caminhoArquivo: string = CAMINHO_MMDB_PADRAO) {
    this.caminhoArquivo = caminhoArquivo;
  }

  private async obterLeitor(): Promise<Reader<CityResponse> | null> {
    if (!this.promessaLeitor) {
      this.promessaLeitor = (async () => {
        try {
          if (!fs.existsSync(this.caminhoArquivo)) {
            return null;
          }
          const buffer = await fs.promises.readFile(this.caminhoArquivo);
          return new mmdb.Reader<CityResponse>(buffer);
        } catch {
          return null;
        }
      })();
    }
    return this.promessaLeitor;
  }

  public async resolverPorIp(ip: string): Promise<LocalizacaoGeograficaAproximada | null> {
    try {
      if (!ip || isIP(ip) === 0 || ehIpPrivadoOuLoopback(ip)) {
        return null;
      }

      const leitor = await this.obterLeitor();
      if (!leitor) {
        return null;
      }

      const resultado = leitor.get(ip);
      const paisCodigo = resultado?.country?.iso_code?.trim().toUpperCase();
      if (!paisCodigo) {
        return null;
      }

      const paisNome =
        resultado?.country?.names?.["pt-BR"] ||
        resultado?.country?.names?.en ||
        paisCodigo;

      const regiao =
        resultado?.subdivisions?.[0]?.names?.["pt-BR"] ||
        resultado?.subdivisions?.[0]?.names?.en ||
        resultado?.subdivisions?.[0]?.iso_code;

      const cidade =
        resultado?.city?.names?.["pt-BR"] ||
        resultado?.city?.names?.en;

      return {
        paisCodigo,
        paisNome,
        ...(regiao ? { regiao } : {}),
        ...(cidade ? { cidade } : {}),
      };
    } catch {
      return null;
    }
  }
}

export const resolvedorGeoIpMmdbPadrao: ResolvedorGeolocalizacaoIp = new ResolvedorGeoIpMmdb();

