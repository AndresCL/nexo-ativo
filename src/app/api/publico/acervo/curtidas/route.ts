import { FieldValue } from "firebase-admin/firestore";
import { NextResponse } from "next/server";
import { z } from "zod";
import { obterServicosAdminFirebase } from "@/infraestrutura/firebase/adminFirebase";

const esquemaCurtida = z.object({
  organizacaoId: z.string().min(1).max(128),
  tipo: z.enum(["produtos", "servicos"]),
  itemId: z.string().min(1).max(128),
  acao: z.enum(["curtir", "descurtir", "compartilhar"]),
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

export async function POST(requisicao: Request) {
  const corpoBruto = await requisicao.json().catch(() => null);
  const validado = esquemaCurtida.safeParse(corpoBruto);
  if (!validado.success) {
    return NextResponse.json({ erro: "Dados inválidos." }, { status: 400 });
  }

  const { organizacaoId, tipo, itemId, acao } = validado.data;
  const ip =
    requisicao.headers.get("x-forwarded-for")?.split(",")[0]?.trim() || "anonimo";

  if (!verificarRateLimit(`${ip}:${organizacaoId}:${tipo}:${itemId}:${acao}`)) {
    return NextResponse.json({ erro: "Muitas solicitações." }, { status: 429 });
  }

  const ref = docEngajamento(organizacaoId, tipo, itemId);
  const atualizacao =
    acao === "compartilhar"
      ? { envios: FieldValue.increment(1), atualizadoEmIso: new Date().toISOString() }
      : {
          curtidas: FieldValue.increment(acao === "curtir" ? 1 : -1),
          atualizadoEmIso: new Date().toISOString(),
        };

  try {
    await ref.set(atualizacao, { merge: true });
    const snap = await ref.get();
    const dados = snap.data();
    const total = Math.max(0, Number(dados?.curtidas ?? 0));
    const envios = Math.max(0, Number(dados?.envios ?? 0));
    return NextResponse.json({ total, envios });
  } catch {
    return NextResponse.json({ erro: "Falha ao registrar interação." }, { status: 500 });
  }
}

