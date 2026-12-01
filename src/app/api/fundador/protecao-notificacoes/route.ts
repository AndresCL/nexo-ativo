import { NextResponse } from "next/server";
import { ZodError } from "zod";
import { obterSessaoAutenticadaServidor } from "@/infraestrutura/firebase/sessaoServidor";
import { obterServicosAdminFirebase } from "@/infraestrutura/firebase/adminFirebase";
import { verificarPrivilegioFundador } from "@/dominio/permissoes/autorizadorOrganizacao";
import { salvarControleProtecao } from "@/infraestrutura/notificacoes/protecaoAbusoServidor";
import { origemNotificacoesPermitida } from "@/infraestrutura/notificacoes/origemNotificacoesServidor";

export async function PUT(req: Request) {
  if (!origemNotificacoesPermitida(req))
    return NextResponse.json({ erro: "Origem não permitida." }, { status: 403 });
  const usuario = await obterSessaoAutenticadaServidor();
  if (!usuario || !verificarPrivilegioFundador(usuario))
    return NextResponse.json({ erro: "Acesso restrito à plataforma." }, { status: 403 });
  try {
    await salvarControleProtecao(
      obterServicosAdminFirebase().bancoDadosAdmin,
      usuario,
      await req.json().catch(() => null),
    );
    return NextResponse.json({ salvo: true });
  } catch (erro) {
    return NextResponse.json(
      {
        erro:
          erro instanceof ZodError
            ? erro.issues[0]?.message
            : "Não foi possível atualizar a proteção.",
      },
      { status: erro instanceof ZodError ? 400 : 500 },
    );
  }
}
