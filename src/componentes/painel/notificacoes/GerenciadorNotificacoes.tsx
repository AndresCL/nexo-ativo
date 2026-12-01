"use client";
import { useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import { GavetaAjudaPainel } from "@/componentes/ajuda/GavetaAjudaPainel";
import { Botao } from "@/componentes/interface/Botao";
import { notificar } from "@/componentes/interface/notificacoes/notificar";
import type { ConfiguracaoEmailOrganizacao } from "@/dominio/email/tiposEmailTransacional";
import type { ConfiguracaoWhatsappOrganizacao } from "@/dominio/notificacoes/tiposNotificacoes";

export interface PropriedadesGerenciadorNotificacoes {
  readonly organizacaoId: string;
  readonly nomeOrganizacao: string;
  readonly emailInicial: ConfiguracaoEmailOrganizacao | null;
  readonly whatsappInicial: ConfiguracaoWhatsappOrganizacao | null;
  readonly historico: readonly {
    id: string;
    estado: string;
    destinatario: string;
    criadoEmIso: string;
    motivo: string;
    tipo?: string;
  }[];
}
const ROTULOS: Record<string, string> = {
  pendente: "Aguardando envio",
  processando: "Processando",
  aceita: "Aceita pela Meta",
  enviada: "Enviada",
  entregue: "Entregue",
  lida: "Lida",
  falhou: "Falhou",
  incerto: "Envio sem confirmação",
  cancelada: "Cancelada",
  bloqueada: "Bloqueada pela proteção de consumo",
};
const classeCampo =
  "mt-2 block w-full rounded-lg border border-neutral-300 bg-white px-3 py-2.5 text-base";

export function GerenciadorNotificacoes({
  organizacaoId,
  nomeOrganizacao,
  emailInicial,
  whatsappInicial,
  historico,
}: PropriedadesGerenciadorNotificacoes) {
  const router = useRouter();
  const [emailAtivo, setEmailAtivo] = useState(
    emailInicial?.notificarEquipeNovasSolicitacoes ?? false,
  );
  const [emailEquipe, setEmailEquipe] = useState(
    emailInicial?.emailsDestinatariosEquipe.join(", ") ?? "",
  );
  const [confirmacaoVisitante, setConfirmacaoVisitante] = useState(
    emailInicial?.enviarConfirmacaoVisitante ?? false,
  );
  const [confirmacaoAgendamento, setConfirmacaoAgendamento] = useState(
    emailInicial?.enviarConfirmacaoAgendamentoVisitante ?? true,
  );
  const [responderPara, setResponderPara] = useState(emailInicial?.emailRespostaOpcional ?? "");
  const [whatsappAtivo, setWhatsappAtivo] = useState(whatsappInicial?.habilitado ?? false);
  const [avisarAgendamentos, setAvisarAgendamentos] = useState(
    whatsappInicial?.notificarAgendamentos ?? false,
  );
  const [numero, setNumero] = useState(whatsappInicial?.destinatarios.join(", ") ?? "");
  const [autorizados, setAutorizados] = useState(
    whatsappInicial?.destinatariosAutorizados ?? false,
  );
  const [incluirNome, setIncluirNome] = useState(whatsappInicial?.incluirNomeFormulario ?? false);
  const [salvando, setSalvando] = useState(false);
  async function salvar(evento: FormEvent) {
    evento.preventDefault();
    setSalvando(true);
    try {
      const agora = new Date().toISOString();
      const resposta = await fetch("/api/notificacoes", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          organizacaoId,
          email: {
            organizacaoId,
            notificarEquipeNovasSolicitacoes: emailAtivo,
            emailsDestinatariosEquipe: emailEquipe.trim() ? [emailEquipe.trim().toLowerCase()] : [],
            enviarConfirmacaoVisitante: confirmacaoVisitante,
            enviarConfirmacaoAgendamentoVisitante: confirmacaoAgendamento,
            ...(responderPara.trim()
              ? { emailRespostaOpcional: responderPara.trim().toLowerCase() }
              : {}),
            atualizadoEmIso: agora,
          },
          whatsapp: {
            organizacaoId,
            habilitado: whatsappAtivo,
            notificarAgendamentos: avisarAgendamentos,
            destinatarios: numero.trim() ? [numero.trim()] : [],
            destinatariosAutorizados: autorizados,
            incluirNomeFormulario: incluirNome,
            atualizadoEmIso: agora,
          },
        }),
      });
      const dados = await resposta.json();
      if (!resposta.ok) throw new Error(dados.erro ?? "Não foi possível salvar.");
      notificar.sucesso("Preferências de notificações salvas.");
      router.refresh();
    } catch (falha) {
      notificar.erro(falha instanceof Error ? falha.message : "Não foi possível salvar.");
    } finally {
      setSalvando(false);
    }
  }
  return (
    <div className="space-y-6">
      <header className="flex flex-wrap items-end justify-between gap-4 border-b border-marfim-200/80 pb-4">
        <div className="space-y-1">
          <div className="flex flex-wrap items-center gap-2.5">
            <h1 className="text-xl font-bold tracking-tight text-mineral-950 sm:text-2xl">
              Notificações
            </h1>
            <GavetaAjudaPainel
              varianteGatilho="titulo"
              artigoInicialId="configurar-notificacoes-equipe"
            />
          </div>
          <p className="text-xs leading-relaxed text-mineral-500">
            Avisos para {nomeOrganizacao} e seus visitantes.
          </p>
        </div>
      </header>
      <form onSubmit={salvar} className="max-w-4xl space-y-6">
        <fieldset
          disabled={salvando}
          className="space-y-4 rounded-2xl border border-neutral-200 bg-white p-5"
        >
          <legend className="px-2 text-lg font-semibold">E-mail para a equipe</legend>
          <label className="flex gap-3 text-base">
            <input
              type="checkbox"
              checked={emailAtivo}
              onChange={(e) => setEmailAtivo(e.target.checked)}
            />
            Formulários enviados com a etapa “Dados para retorno” e reservas confirmadas pela Agenda
          </label>
          <label className="block text-sm font-medium">
            E-mail da equipe
            <input
              type="email"
              className={classeCampo}
              value={emailEquipe}
              onChange={(e) => setEmailEquipe(e.target.value)}
              placeholder="comercial@empresa.com.br"
              required={emailAtivo}
            />
          </label>
          <label className="block text-sm font-medium">
            Responder para (opcional)
            <input
              type="email"
              className={classeCampo}
              value={responderPara}
              onChange={(e) => setResponderPara(e.target.value)}
            />
          </label>
          <p className="text-sm text-mineral-600">
            Estes endereços não alteram o e-mail de acesso.
          </p>
        </fieldset>
        <fieldset
          disabled={salvando}
          className="space-y-4 rounded-2xl border border-neutral-200 bg-white p-5"
        >
          <legend className="px-2 text-lg font-semibold">WhatsApp para a equipe</legend>
          <label className="flex gap-3 text-base">
            <input
              type="checkbox"
              checked={whatsappAtivo}
              onChange={(e) => setWhatsappAtivo(e.target.checked)}
            />
            Formulários enviados com a etapa “Dados para retorno”
          </label>
          <label className="flex gap-3 text-base">
            <input
              type="checkbox"
              checked={avisarAgendamentos}
              onChange={(e) => setAvisarAgendamentos(e.target.checked)}
            />
            Reservas confirmadas pela Agenda
          </label>
          <label className="block text-sm font-medium">
            Número da equipe
            <input
              type="tel"
              className={classeCampo}
              value={numero}
              onChange={(e) => {
                setNumero(e.target.value);
                setAutorizados(false);
              }}
              placeholder="+5522999999999"
              pattern="\+[1-9][0-9]{7,14}"
              title="Informe um único número com +, código do país e DDD, sem espaços."
              required={whatsappAtivo || avisarAgendamentos}
            />
          </label>
          <p className="text-sm text-mineral-600">
            Um único número, com código do país e DDD, sem espaços. Ex.: +5522999999999.
          </p>
          <label className="flex items-start gap-3 text-sm">
            <input
              type="checkbox"
              checked={autorizados}
              onChange={(e) => setAutorizados(e.target.checked)}
            />
            O responsável por este número autorizou os avisos.
          </label>
          <label className="flex items-start gap-3 text-sm">
            <input
              type="checkbox"
              checked={incluirNome}
              onChange={(e) => setIncluirNome(e.target.checked)}
            />
            Incluir nome do formulário no aviso (ex.: Pedido de orçamento)
          </label>
          <p className="text-sm text-mineral-600">
            O Nexo Ativo precisa liberar o envio por WhatsApp. Para ver os dados e as respostas do
            visitante, abra o registro pelo botão do aviso.
          </p>
        </fieldset>
        <fieldset
          disabled={salvando}
          className="space-y-4 rounded-2xl border border-neutral-200 bg-white p-5"
        >
          <legend className="px-2 text-lg font-semibold">E-mail para o visitante</legend>
          <label className="flex gap-3 text-base">
            <input
              type="checkbox"
              checked={confirmacaoVisitante}
              onChange={(e) => setConfirmacaoVisitante(e.target.checked)}
            />
            Formulários com “Dados para retorno”: confirmar o recebimento por e-mail ao visitante
          </label>
          <label className="flex gap-3 text-base">
            <input
              type="checkbox"
              checked={confirmacaoAgendamento}
              onChange={(e) => setConfirmacaoAgendamento(e.target.checked)}
            />
            Agendamentos da Agenda: enviar ao visitante um e-mail com data, horário e código da reserva
          </label>
        </fieldset>
        <Botao type="submit" carregando={salvando} textoCarregando="Salvando...">
          Salvar preferências
        </Botao>
      </form>
      <section className="max-w-4xl space-y-3 rounded-2xl border border-neutral-200 bg-white p-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h2 className="text-lg font-semibold">Histórico do WhatsApp</h2>
          <Botao
            variante="operacional_secundario"
            tamanho="compacto"
            onClick={() => router.refresh()}
          >
            Atualizar
          </Botao>
        </div>
        {!historico.length ? (
          <p className="text-sm">Nenhum aviso registrado.</p>
        ) : (
          <ul className="divide-y divide-neutral-200">
            {historico.map((item) => (
              <li key={item.id} className="flex flex-wrap justify-between gap-2 py-3 text-sm">
                <span>{item.destinatario}</span>
                <span>{item.tipo === "agendamento" ? "Agendamento" : "Formulário"}</span>
                <span>{ROTULOS[item.estado] ?? "Aguardando atualização"}</span>
                <time>
                  {new Date(item.criadoEmIso).toLocaleString("pt-BR", {
                    timeZone: "America/Sao_Paulo",
                  })}
                </time>
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}
