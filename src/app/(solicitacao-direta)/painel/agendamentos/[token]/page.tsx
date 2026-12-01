import type { Metadata } from "next";
import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { obterSessaoAutenticadaServidor } from "@/infraestrutura/firebase/sessaoServidor";
import { obterServicosAdminFirebase } from "@/infraestrutura/firebase/adminFirebase";
import { localizarAgendamentoAutorizado } from "@/infraestrutura/painel/leitorAgendamentoDiretoServidor";
import { ehTokenSolicitacaoValido } from "@/dominio/notificacoes/linksSolicitacao";

export const metadata: Metadata = {
  title: "Detalhes do agendamento",
  robots: { index: false, follow: false },
};
export const dynamic = "force-dynamic";

export default async function PaginaAgendamentoDireto({
  params,
}: {
  readonly params: Promise<{ token: string }>;
}) {
  const { token } = await params;
  if (!ehTokenSolicitacaoValido(token)) notFound();
  const retorno = encodeURIComponent(`/painel/agendamentos/${token}`);
  const usuario = await obterSessaoAutenticadaServidor();
  if (!usuario) redirect(`/entrar?retorno=${retorno}`);
  if (!usuario.emailVerificado && usuario.papelPlataforma !== "fundador")
    redirect(`/verificar-email?retorno=${retorno}`);
  const alvo = await localizarAgendamentoAutorizado(
    obterServicosAdminFirebase().bancoDadosAdmin,
    usuario,
    token,
  );
  if (!alvo) notFound();
  const a = alvo.agendamento;
  const campos = [
    ["Código de confirmação", a.codigoConfirmacao],
    [
      "Situação",
      {
        confirmado: "Confirmado",
        cancelado: "Cancelado",
        concluido: "Concluído",
        nao_compareceu: "Não compareceu",
      }[a.situacao],
    ],
    ["Data", a.dataIso.split("-").reverse().join("/")],
    ["Horário", `${a.horarioInicio} às ${a.horarioFim} (${a.fusoHorario})`],
    ["Nome", a.nomeVisitante],
    ["E-mail", a.emailVisitante],
    ["Telefone / WhatsApp", a.telefoneOuWhatsapp],
    ["Observações do visitante", a.observacoesVisitante],
  ];
  return (
    <main className="mx-auto max-w-3xl space-y-6 p-5 sm:p-8">
      <p className="font-semibold">{alvo.organizacao.nome}</p>
      <h1 className="text-2xl font-bold">Detalhes do agendamento</h1>
      <dl className="space-y-4 rounded-xl border bg-white p-5">
        {campos
          .filter(([, valor]) => valor)
          .map(([rotulo, valor]) => (
            <div key={rotulo}>
              <dt className="text-sm font-semibold">{rotulo}</dt>
              <dd className="whitespace-pre-wrap break-words">{valor}</dd>
            </div>
          ))}
      </dl>
      <Link href="/painel/agenda" className="underline">
        Ir para a Agenda
      </Link>
    </main>
  );
}
