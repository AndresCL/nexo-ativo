import { notFound, redirect } from "next/navigation";
import {
  exigirSessaoAutenticadaServidor,
  listarVinculosOrganizacaoServidor,
} from "@/infraestrutura/firebase/sessaoServidor";
import { carregarContextoSolicitacoesOrganizacaoServidor } from "@/infraestrutura/painel/leitorSolicitacoesOrganizacaoServidor";
import {
  lerCanaisNotificacao,
  lerHistoricoWhatsapp,
} from "@/infraestrutura/painel/leitorNotificacoesServidor";
import { GerenciadorNotificacoes } from "@/componentes/painel/notificacoes/GerenciadorNotificacoes";

export default async function PaginaNotificacoes() {
  const usuario = await exigirSessaoAutenticadaServidor();
  const vinculo = (await listarVinculosOrganizacaoServidor(usuario.uid))[0];
  if (!vinculo) redirect("/painel");
  const contexto = await carregarContextoSolicitacoesOrganizacaoServidor(
    usuario,
    vinculo.organizacaoId,
  );
  if (!contexto?.podeConfigurarEmail) notFound();
  const [canais, historico] = await Promise.all([
    lerCanaisNotificacao(vinculo.organizacaoId),
    lerHistoricoWhatsapp(vinculo.organizacaoId),
  ]);
  return (
    <GerenciadorNotificacoes
      organizacaoId={vinculo.organizacaoId}
      nomeOrganizacao={contexto.organizacao.nome}
      emailInicial={canais.email}
      whatsappInicial={canais.whatsapp}
      historico={historico}
    />
  );
}
