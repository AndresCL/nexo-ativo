import { NextResponse } from "next/server";
import { ZodError } from "zod";
import { obterSessaoAutenticadaServidor } from "@/infraestrutura/firebase/sessaoServidor";
import { obterServicosAdminFirebase } from "@/infraestrutura/firebase/adminFirebase";
import { salvarNotificacoesOrganizacao } from "@/infraestrutura/painel/configuracaoNotificacoesServidor";
import { ErroAcessoNegado } from "@/dominio/erros/errosDominio";
import { origemNotificacoesPermitida } from "@/infraestrutura/notificacoes/origemNotificacoesServidor";

export async function PUT(req: Request) {
  if (!origemNotificacoesPermitida(req))
    return NextResponse.json({ erro: "Origem não permitida." }, { status: 403 });
  const usuario = await obterSessaoAutenticadaServidor();
  if (!usuario) return NextResponse.json({ erro: "Entre na sua conta." }, { status: 401 });
  const dados = await req.json().catch(() => null);
  try {
    await salvarNotificacoesOrganizacao(
      obterServicosAdminFirebase().bancoDadosAdmin,
      usuario,
      dados,
    );
    return NextResponse.json({ salvo: true });
  } catch (erro) {
    if (erro instanceof ZodError)
      return NextResponse.json(
        { erro: erro.issues[0]?.message ?? "Dados inválidos." },
        { status: 400 },
      );
    if (erro instanceof ErroAcessoNegado)
      return NextResponse.json(
        { erro: "Você não pode configurar esta organização." },
        { status: 403 },
      );
    return NextResponse.json({ erro: "Não foi possível salvar as notificações." }, { status: 500 });
  }
}
