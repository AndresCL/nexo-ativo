import { FieldValue } from "firebase-admin/firestore";
import { NextResponse } from "next/server";
import { z } from "zod";
import { obterServicosAdminFirebase } from "@/infraestrutura/firebase/adminFirebase";

const esquemaEngajamentoAcervo = z.object({
  organizacaoId: z.string().min(1).max(128),
  tipo: z.enum(["produtos", "servicos"]),
  itemId: z.string().min(1).max(128),
  acao: z.enum(["curtir", "descurtir", "compartilhar", "visualizar"]),
  unica: z.boolean().optional(),
});

const janelaRateLimit = new Map<string, number>();

function verificarRateLimit(chave: string, intervaloMs = 1500): boolean {
  const agora = Date.now();
  const ultimo = janelaRateLimit.get(chave) ?? 0;
  if (agora - ultimo < intervaloMs) return false;
  janelaRateLimit.set(chave, agora);
  if (janelaRateLimit.size > 5000) {
    janelaRateLimit.clear();
  }
  return true;
}

function docEngajamento(organizacaoId: string, tipo: string, itemId: string) {
  const { bancoDadosAdmin } = obterServicosAdminFirebase();
  return bancoDadosAdmin
    .collection("organizacoes")
    .doc(organizacaoId)
    .collection("engajamentoAcervo")
    .doc(`${tipo}_${itemId}`);
}

export async function GET(requisicao: Request) {
  const { searchParams } = new URL(requisicao.url);
  const organizacaoId = searchParams.get("organizacaoId")?.trim() ?? "";
  const tipo = searchParams.get("tipo")?.trim() ?? "";
  const itemId = searchParams.get("itemId")?.trim() ?? "";

  if (!organizacaoId || !itemId || (tipo !== "produtos" && tipo !== "servicos")) {
    return NextResponse.json({ erro: "Parâmetros inválidos." }, { status: 400 });
  }

  try {
    const snap = await docEngajamento(organizacaoId, tipo, itemId).get();
    const dados = snap.data();
    const total = Math.max(0, Number(dados?.curtidas ?? 0));
    const envios = Math.max(0, Number(dados?.envios ?? 0));
    return NextResponse.json({ total, envios });
  } catch {
    return NextResponse.json({ total: 0, envios: 0 });
  }
}

function obterDataIsoBrasilia(agora = new Date()): string {
  return new Intl.DateTimeFormat("en-CA", {
    timeZone: "America/Sao_Paulo",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(agora);
}

export async function POST(requisicao: Request) {
  const corpoBruto = await requisicao.json().catch(() => null);
  const validado = esquemaEngajamentoAcervo.safeParse(corpoBruto);
  if (!validado.success) {
    return NextResponse.json({ erro: "Dados inválidos." }, { status: 400 });
  }

  const { organizacaoId, tipo, itemId, acao, unica } = validado.data;
  const ip =
    requisicao.headers.get("x-forwarded-for")?.split(",")[0]?.trim() || "anonimo";

  if (!verificarRateLimit(`${ip}:${organizacaoId}:${tipo}:${itemId}:${acao}`)) {
    return NextResponse.json({ erro: "Muitas solicitações." }, { status: 429 });
  }

  const ref = docEngajamento(organizacaoId, tipo, itemId);
  const agora = new Date();
  const agoraIso = agora.toISOString();
  const dataIso = obterDataIsoBrasilia(agora);

  try {
    if (acao === "visualizar") {
      await ref.set(
        {
          visualizacoes: FieldValue.increment(1),
          ...(unica ? { visualizacoesUnicas: FieldValue.increment(1) } : {}),
          porDia: {
            [dataIso]: {
              visualizacoes: FieldValue.increment(1),
              ...(unica ? { visualizacoesUnicas: FieldValue.increment(1) } : {}),
            },
          },
          atualizadoEmIso: agoraIso,
        },
        { merge: true },
      );
      return NextResponse.json({ ok: true });
    }

    if (acao === "compartilhar") {
      await ref.set(
        {
          envios: FieldValue.increment(1),
          porDia: { [dataIso]: { envios: FieldValue.increment(1) } },
          atualizadoEmIso: agoraIso,
        },
        { merge: true },
      );
      const snap = await ref.get();
      const dados = snap.data();
      return NextResponse.json({
        total: Math.max(0, Number(dados?.curtidas ?? 0)),
        envios: Math.max(0, Number(dados?.envios ?? 0)),
      });
    }

    const { bancoDadosAdmin } = obterServicosAdminFirebase();
    const resultado = await bancoDadosAdmin.runTransaction(async (tx) => {
      const snap = await tx.get(ref);
      const dados = snap.data() ?? {};
      const curtidasAtual = Math.max(0, Number(dados.curtidas ?? 0));
      const enviosAtual = Math.max(0, Number(dados.envios ?? 0));
      const delta = acao === "curtir" ? 1 : -1;
      const novasCurtidas = Math.max(0, curtidasAtual + delta);

      const porDiaAtual = (dados.porDia as Record<string, Record<string, unknown>> | undefined)?.[
        dataIso
      ];
      const curtidasDiaAtual = Math.max(0, Number(porDiaAtual?.curtidas ?? 0));
      const novasCurtidasDia = Math.max(0, curtidasDiaAtual + delta);

      tx.set(
        ref,
        {
          curtidas: novasCurtidas,
          porDia: { [dataIso]: { curtidas: novasCurtidasDia } },
          atualizadoEmIso: agoraIso,
        },
        { merge: true },
      );

      return { total: novasCurtidas, envios: enviosAtual };
    });

    return NextResponse.json(resultado);
  } catch {
    return NextResponse.json({ erro: "Falha ao registrar interação." }, { status: 500 });
  }
}

