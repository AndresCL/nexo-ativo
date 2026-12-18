import fs from "node:fs";
import path from "node:path";
import { Readable } from "node:stream";
import { pipeline } from "node:stream/promises";
import { fileURLToPath } from "node:url";
import { createGunzip } from "node:zlib";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const DIRETORIO_DADOS = path.resolve(__dirname, "../dados");
const CAMINHO_DESTINO = path.join(DIRETORIO_DADOS, "dbip-city-lite.mmdb");
const CAMINHO_TEMPORARIO = `${CAMINHO_DESTINO}.tmp`;
const TAMANHO_MINIMO_BYTES = 10 * 1024 * 1024;
const DIAS_MAXIMOS_CACHE = 30;
const MARCADOR_METADADOS_MMDB = Buffer.from([
  0xab, 0xcd, 0xef, 0x4d, 0x61, 0x78, 0x4d, 0x69, 0x6e, 0x64, 0x2e, 0x63, 0x6f, 0x6d,
]);

function arquivoCacheValido() {
  if (!fs.existsSync(CAMINHO_DESTINO)) return false;
  const stats = fs.statSync(CAMINHO_DESTINO);
  if (stats.size < TAMANHO_MINIMO_BYTES) return false;
  const idadeDias = (Date.now() - stats.mtimeMs) / (1000 * 60 * 60 * 24);
  return idadeDias < DIAS_MAXIMOS_CACHE;
}

function validarCabecalhoMmdb(caminho) {
  const stats = fs.statSync(caminho);
  if (stats.size < TAMANHO_MINIMO_BYTES) return false;
  const tamanhoCauda = Math.min(stats.size, 128 * 1024);
  const buffer = Buffer.alloc(tamanhoCauda);
  const fd = fs.openSync(caminho, "r");
  try {
    fs.readSync(fd, buffer, 0, tamanhoCauda, stats.size - tamanhoCauda);
    return buffer.includes(MARCADOR_METADADOS_MMDB);
  } finally {
    fs.closeSync(fd);
  }
}

function gerarUrlsCandidatas() {
  const agora = new Date();
  const atual = `${agora.getUTCFullYear()}-${String(agora.getUTCMonth() + 1).padStart(2, "0")}`;
  const anteriorData = new Date(Date.UTC(agora.getUTCFullYear(), agora.getUTCMonth() - 1, 1));
  const anterior = `${anteriorData.getUTCFullYear()}-${String(anteriorData.getUTCMonth() + 1).padStart(2, "0")}`;
  return [
    `https://download.db-ip.com/free/dbip-city-lite-${atual}.mmdb.gz`,
    `https://download.db-ip.com/free/dbip-city-lite-${anterior}.mmdb.gz`,
  ];
}

async function main() {
  if (arquivoCacheValido() && validarCabecalhoMmdb(CAMINHO_DESTINO)) {
    console.log("[geoip] Base dbip-city-lite.mmdb já está presente e atualizada.");
    return;
  }

  fs.mkdirSync(DIRETORIO_DADOS, { recursive: true });
  const obrigatorio = process.env.GEOIP_DOWNLOAD_OBRIGATORIO === "true";

  for (const url of gerarUrlsCandidatas()) {
    try {
      console.log(`[geoip] Baixando base DB-IP City Lite: ${url}`);
      const resposta = await fetch(url, { signal: AbortSignal.timeout(60_000) });
      if (!resposta.ok || !resposta.body) {
        continue;
      }

      const fluxoEntrada = Readable.fromWeb(resposta.body);
      const descompressor = createGunzip();
      const fluxoSaida = fs.createWriteStream(CAMINHO_TEMPORARIO);

      await pipeline(fluxoEntrada, descompressor, fluxoSaida);

      if (!validarCabecalhoMmdb(CAMINHO_TEMPORARIO)) {
        fs.rmSync(CAMINHO_TEMPORARIO, { force: true });
        throw new Error("Arquivo MMDB baixado falhou na verificação de integridade.");
      }

      fs.renameSync(CAMINHO_TEMPORARIO, CAMINHO_DESTINO);
      console.log("[geoip] Base dbip-city-lite.mmdb validada e salva com sucesso.");
      return;
    } catch (erro) {
      fs.rmSync(CAMINHO_TEMPORARIO, { force: true });
      console.warn(`[geoip] Falha ao baixar de ${url}:`, erro instanceof Error ? erro.message : erro);
    }
  }

  const mensagem =
    "[geoip] Não foi possível baixar dbip-city-lite.mmdb. A telemetria funcionará sem localização (fail-open).";
  if (obrigatorio) {
    throw new Error(mensagem);
  }
  console.warn(mensagem);
}

await main();

