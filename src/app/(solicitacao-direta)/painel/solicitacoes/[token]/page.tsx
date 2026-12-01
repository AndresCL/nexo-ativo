import type { Metadata } from "next";
import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { obterSessaoAutenticadaServidor } from "@/infraestrutura/firebase/sessaoServidor";
import { obterServicosAdminFirebase } from "@/infraestrutura/firebase/adminFirebase";
import { localizarSolicitacaoAutorizada } from "@/infraestrutura/painel/leitorSolicitacaoDiretaServidor";
import { carregarContextoSolicitacoesOrganizacaoServidor } from "@/infraestrutura/painel/leitorSolicitacoesOrganizacaoServidor";
import {
  caminhoSolicitacaoDireta,
  ehTokenSolicitacaoValido,
} from "@/dominio/notificacoes/linksSolicitacao";
import { GerenciadorSolicitacoesPainel } from "@/componentes/painel/solicitacoes/GerenciadorSolicitacoesPainel";
import { ProvedorPoliticaPublicidade } from "@/componentes/painel/ProvedorPoliticaPublicidade";

export const metadata: Metadata = {
  title: "Detalhes da solicitação",
  robots: { index: false, follow: false },
};
export const dynamic = "force-dynamic";

export default async function PaginaSolicitacaoDireta({
  params,
}: {
  readonly params: Promise<{ token: string }>;
}) {
  const { token } = await params;
  if (!ehTokenSolicitacaoValido(token)) notFound();
  const retorno = encodeURIComponent(caminhoSolicitacaoDireta(token));
  const usuario = await obterSessaoAutenticadaServidor();
  if (!usuario) redirect(`/entrar?retorno=${retorno}`);
  if (!usuario.emailVerificado && usuario.papelPlataforma !== "fundador")
    redirect(`/verificar-email?retorno=${retorno}`);
  const { bancoDadosAdmin } = obterServicosAdminFirebase();
  const alvo = await localizarSolicitacaoAutorizada(bancoDadosAdmin, usuario, token);
  if (!alvo) notFound();
  const contexto = await carregarContextoSolicitacoesOrganizacaoServidor(
    usuario,
    alvo.organizacaoId,
    alvo.solicitacaoId,
  );
  if (!contexto || contexto.solicitacoes.length !== 1) notFound();
  return (
    <ProvedorPoliticaPublicidade codigoPerfil={contexto.organizacao.perfilPublicidade ?? "padrao"}>
      <main className="mx-auto max-w-6xl space-y-6 p-5 sm:p-8">
        <p className="text-sm font-semibold">
          {contexto.organizacao.nome} ·{" "}
          <Link href="/painel" className="underline">
            Meu painel
          </Link>
        </p>
        <GerenciadorSolicitacoesPainel
          organizacaoId={alvo.organizacaoId}
          nomeOrganizacao={contexto.organizacao.nome}
          solicitacoesIniciais={contexto.solicitacoes}
          profissionaisAtivos={contexto.profissionais}
          solicitacaoInicialId={alvo.solicitacaoId}
          podeGerenciarSolicitacoes={contexto.podeGerenciarSolicitacoes}
          podeConfigurarEmail={false}
          identificadorLocalGoogle={contexto.identificadorLocalGoogle}
        />
      </main>
    </ProvedorPoliticaPublicidade>
  );
}
