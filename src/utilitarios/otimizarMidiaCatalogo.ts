"use client";

export const LIMITE_TAMANHO_VIDEO_CATALOGO_BYTES = 10 * 1024 * 1024;
export const LIMITE_DURACAO_VIDEO_CATALOGO_SEGUNDOS = 60;
export const TIPOS_MIME_VIDEO_CATALOGO_ACEITOS = [
  "video/mp4",
  "video/webm",
  "video/quicktime",
] as const;

export interface ResultadoPreparacaoVideoCatalogo {
  readonly arquivoVideo: File;
  readonly posterArquivo: File | null;
  readonly duracaoSegundos: number;
}

export function ehArquivoVideoMov(arquivo: File): boolean {
  const tipo = arquivo.type.toLowerCase();
  const nome = arquivo.name.toLowerCase();
  return tipo === "video/quicktime" || nome.endsWith(".mov");
}

export function ehArquivoVideoCatalogo(arquivo: File): boolean {
  const tipo = arquivo.type.toLowerCase();
  if (tipo.startsWith("video/")) return true;
  const nome = arquivo.name.toLowerCase();
  return nome.endsWith(".mp4") || nome.endsWith(".webm") || nome.endsWith(".mov");
}

/**
 * Converte um vídeo `.mov` (ex.: gravado no iPhone) para `.mp4` (H.264, 720p)
 * usando `@ffmpeg/ffmpeg` single-thread carregado sob demanda no navegador.
 */
export async function converterMovParaMp4(
  arquivo: File,
  aoProgresso?: (percentual: number) => void,
): Promise<File> {
  const [{ FFmpeg }, { fetchFile, toBlobURL }] = await Promise.all([
    import("@ffmpeg/ffmpeg"),
    import("@ffmpeg/util"),
  ]);

  const ffmpeg = new FFmpeg();
  if (aoProgresso) {
    ffmpeg.on("progress", ({ progress }) => {
      aoProgresso(Math.min(99, Math.max(0, Math.round(progress * 100))));
    });
  }

  const baseCoreUrl = "https://unpkg.com/@ffmpeg/core@0.12.6/dist/umd";
  const [coreURL, wasmURL] = await Promise.all([
    toBlobURL(`${baseCoreUrl}/ffmpeg-core.js`, "text/javascript"),
    toBlobURL(`${baseCoreUrl}/ffmpeg-core.wasm`, "application/wasm"),
  ]);

  await ffmpeg.load({ coreURL, wasmURL });

  const entrada = "entrada.mov";
  const saida = "saida.mp4";
  try {
    await ffmpeg.writeFile(entrada, await fetchFile(arquivo));
    await ffmpeg.exec([
      "-i",
      entrada,
      "-vf",
      "scale='min(720,iw)':-2",
      "-c:v",
      "libx264",
      "-preset",
      "ultrafast",
      "-crf",
      "28",
      "-c:a",
      "aac",
      "-b:a",
      "96k",
      "-movflags",
      "+faststart",
      saida,
    ]);

    const dadosSaida = await ffmpeg.readFile(saida);
    const bytes =
      dadosSaida instanceof Uint8Array
        ? new Uint8Array(dadosSaida)
        : new TextEncoder().encode(dadosSaida);
    const nomeBase = arquivo.name.replace(/\.[^.]+$/, "") || "video";
    return new File([bytes], `${nomeBase}.mp4`, { type: "video/mp4" });
  } finally {
    await ffmpeg.deleteFile(entrada).catch(() => {});
    await ffmpeg.deleteFile(saida).catch(() => {});
    ffmpeg.terminate();
  }
}

/**
 * Lê a duração do vídeo e gera um poster JPEG leve do primeiro frame via `<canvas>`.
 * Sempre revoga o ObjectURL no `finally` para evitar vazamento de memória.
 */
export async function extrairMetadadosEPosterVideo(arquivo: File): Promise<{
  readonly duracaoSegundos: number;
  readonly posterArquivo: File | null;
}> {
  const urlObjeto = URL.createObjectURL(arquivo);
  try {
    const video = document.createElement("video");
    video.preload = "metadata";
    video.muted = true;
    video.playsInline = true;
    video.src = urlObjeto;

    await new Promise<void>((resolver, rejeitar) => {
      video.onloadedmetadata = () => resolver();
      video.onerror = () =>
        rejeitar(new Error("Não foi possível ler os metadados do vídeo selecionado."));
    });

    const duracaoSegundos = Number.isFinite(video.duration)
      ? Math.round(video.duration)
      : 0;

    let posterArquivo: File | null = null;
    try {
      const instanteAlvo = Math.min(0.2, Math.max(0, (video.duration || 0) * 0.1));
      await new Promise<void>((resolver) => {
        const concluir = () => resolver();
        video.onseeked = concluir;
        video.onerror = concluir;
        video.currentTime = instanteAlvo;
      });

      const larguraOriginal = video.videoWidth || 720;
      const alturaOriginal = video.videoHeight || 1280;
      const escala = Math.min(1, 1080 / Math.max(larguraOriginal, alturaOriginal));
      const largura = Math.max(1, Math.round(larguraOriginal * escala));
      const altura = Math.max(1, Math.round(alturaOriginal * escala));

      const canvas = document.createElement("canvas");
      canvas.width = largura;
      canvas.height = altura;
      const ctx = canvas.getContext("2d");
      if (ctx) {
        ctx.drawImage(video, 0, 0, largura, altura);
        const blob = await new Promise<Blob | null>((resolver) => {
          canvas.toBlob((resultado) => resolver(resultado), "image/jpeg", 0.82);
        });
        if (blob) {
          const nomeBase = arquivo.name.replace(/\.[^.]+$/, "") || "poster";
          posterArquivo = new File([blob], `${nomeBase}-poster.jpg`, {
            type: "image/jpeg",
          });
        }
      }
    } catch {
      posterArquivo = null;
    }

    return { duracaoSegundos, posterArquivo };
  } finally {
    URL.revokeObjectURL(urlObjeto);
  }
}

/**
 * Pipeline completo para vídeos de produtos e serviços:
 * 1) Converte `.mov` para `.mp4` sob demanda (otimizado para smartphones)
 * 2) Valida tamanho (<= 10 MB) e duração (<= 30s)
 * 3) Gera poster JPEG automático para carregamento instantâneo e preview OG
 */
export async function prepararVideoCatalogoParaUpload(
  arquivoOriginal: File,
  aoStatus?: (mensagem: string) => void,
): Promise<ResultadoPreparacaoVideoCatalogo> {
  let arquivoVideo = arquivoOriginal;

  if (ehArquivoVideoMov(arquivoOriginal)) {
    aoStatus?.("Otimizando vídeo .mov para smartphones...");
    arquivoVideo = await converterMovParaMp4(arquivoOriginal, (pct) => {
      aoStatus?.(`Otimizando vídeo para celular (${pct}%)...`);
    });
  } else if (
    arquivoOriginal.type !== "video/mp4" &&
    arquivoOriginal.type !== "video/webm"
  ) {
    throw new Error("Formato de vídeo não suportado. Envie MP4, WebM ou MOV.");
  }

  if (arquivoVideo.size > LIMITE_TAMANHO_VIDEO_CATALOGO_BYTES) {
    throw new Error(
      "Vídeo muito grande para smartphones. O limite máximo é 10 MB.",
    );
  }

  aoStatus?.("Gerando capa do vídeo...");
  const { duracaoSegundos, posterArquivo } =
    await extrairMetadadosEPosterVideo(arquivoVideo);

  if (duracaoSegundos > LIMITE_DURACAO_VIDEO_CATALOGO_SEGUNDOS) {
    throw new Error(
      `O vídeo tem ${duracaoSegundos}s. O limite máximo é ${LIMITE_DURACAO_VIDEO_CATALOGO_SEGUNDOS} segundos.`,
    );
  }

  return {
    arquivoVideo,
    posterArquivo,
    duracaoSegundos,
  };
}

