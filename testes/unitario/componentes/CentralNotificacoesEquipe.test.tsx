import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { GerenciadorNotificacoes } from "@/componentes/painel/notificacoes/GerenciadorNotificacoes";
import { notificar } from "@/componentes/interface/notificacoes/notificar";

vi.mock("next/navigation", () => ({
  useRouter: () => ({ refresh: vi.fn() }),
  usePathname: () => "/painel/notificacoes",
}));
afterEach(() => {
  vi.unstubAllGlobals();
  notificar.limpar();
});

describe("Central de notificações da equipe", () => {
  it("abre o manual de Notificações diretamente pelo botão de ajuda", async () => {
    render(
      <GerenciadorNotificacoes
        organizacaoId="org-a"
        nomeOrganizacao="Empresa A"
        emailInicial={null}
        whatsappInicial={null}
        historico={[]}
      />,
    );
    fireEvent.click(screen.getByRole("button", { name: "Como funciona esta página" }));
    expect(await screen.findByRole("heading", { name: "Como configurar as notificações" })).toBeVisible();
    expect(screen.getByText("Escolha as confirmações ao visitante")).toBeVisible();
    expect(screen.queryByRole("textbox", { name: "Buscar na central de ajuda" })).not.toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "Fechar central de ajuda" }));
  });
  it.each([true, false])("permite alterar a confirmação de agendamento inicialmente %s sem alterar formulários", async (inicial) => {
    const requisitar = vi.fn().mockResolvedValue(new Response(JSON.stringify({ salvo: true })));
    vi.stubGlobal("fetch", requisitar);
    render(
      <GerenciadorNotificacoes
        organizacaoId="org-a"
        nomeOrganizacao="Empresa A"
        emailInicial={{
          organizacaoId: "org-a",
          notificarEquipeNovasSolicitacoes: false,
          emailsDestinatariosEquipe: [],
          enviarConfirmacaoVisitante: true,
          enviarConfirmacaoAgendamentoVisitante: inicial,
          atualizadoEmIso: "2026-12-01T10:00:00.000Z",
        }}
        whatsappInicial={null}
        historico={[]}
      />,
    );
    const opcao = screen.getByLabelText(/Agendamentos da Agenda: enviar ao visitante/);
    expect(opcao).toHaveProperty("checked", inicial);
    fireEvent.click(opcao);
    fireEvent.click(screen.getByRole("button", { name: "Salvar preferências" }));
    await waitFor(() => expect(requisitar).toHaveBeenCalledOnce());
    const payload = JSON.parse(requisitar.mock.calls[0]![1].body);
    expect(payload.email.enviarConfirmacaoAgendamentoVisitante).toBe(!inicial);
    expect(payload.email.enviarConfirmacaoVisitante).toBe(true);
  });
  it("salva canais independentes e não preenche e-mail de login ou telefone do lead", async () => {
    const requisitar = vi.fn().mockResolvedValue(new Response(JSON.stringify({ salvo: true })));
    vi.stubGlobal("fetch", requisitar);
    render(
      <GerenciadorNotificacoes
        organizacaoId="org-a"
        nomeOrganizacao="Empresa A"
        emailInicial={null}
        whatsappInicial={null}
        historico={[]}
      />,
    );
    expect(screen.getByLabelText(/E-mail da equipe/)).toHaveValue("");
    expect(screen.getByLabelText(/Número da equipe/)).toHaveValue("");
    expect(screen.getByLabelText(/Reservas confirmadas pela Agenda/)).not.toBeChecked();
    fireEvent.change(screen.getByLabelText(/E-mail da equipe/), {
      target: { value: "comercial@empresa.com" },
    });
    fireEvent.click(screen.getByLabelText(/Formulários enviados com a etapa “Dados para retorno” e reservas confirmadas pela Agenda/));
    fireEvent.click(screen.getByRole("button", { name: "Salvar preferências" }));
    await waitFor(() => expect(requisitar).toHaveBeenCalledOnce());
    const payload = JSON.parse(requisitar.mock.calls[0]![1].body);
    expect(payload.email.emailsDestinatariosEquipe).toEqual(["comercial@empresa.com"]);
    expect(payload.email.enviarConfirmacaoAgendamentoVisitante).toBe(true);
    expect(payload.whatsapp.habilitado).toBe(false);
    expect(payload.whatsapp.notificarAgendamentos).toBe(false);
  });
  it("permite avisos de agendamento no mesmo número sem ativar os formulários", async () => {
    const requisitar = vi.fn().mockResolvedValue(new Response(JSON.stringify({ salvo: true })));
    vi.stubGlobal("fetch", requisitar);
    render(
      <GerenciadorNotificacoes
        organizacaoId="org-a"
        nomeOrganizacao="Empresa A"
        emailInicial={null}
        whatsappInicial={null}
        historico={[]}
      />,
    );
    fireEvent.click(screen.getByLabelText(/Reservas confirmadas pela Agenda/));
    fireEvent.change(screen.getByLabelText(/Número da equipe/), {
      target: { value: "+5522999990000" },
    });
    fireEvent.click(screen.getByLabelText(/O responsável por este número/));
    fireEvent.click(screen.getByRole("button", { name: "Salvar preferências" }));
    await waitFor(() => expect(requisitar).toHaveBeenCalledOnce());
    const payload = JSON.parse(requisitar.mock.calls[0]![1].body);
    expect(payload.whatsapp).toMatchObject({
      habilitado: false,
      notificarAgendamentos: true,
      destinatarios: ["+5522999990000"],
      destinatariosAutorizados: true,
    });
  });
  it("editar o destinatário exige confirmar novamente a autorização", () => {
    render(
      <GerenciadorNotificacoes
        organizacaoId="org-a"
        nomeOrganizacao="Empresa A"
        emailInicial={null}
        historico={[]}
        whatsappInicial={{
          organizacaoId: "org-a",
          habilitado: true,
          destinatarios: ["+5522999990000"],
          destinatariosAutorizados: true,
          incluirNomeFormulario: false,
        }}
      />,
    );
    const autorizacao = screen.getByLabelText(/O responsável por este número/);
    expect(autorizacao).toBeChecked();
    fireEvent.change(screen.getByLabelText(/Número da equipe/), {
      target: { value: "+5522999991111" },
    });
    expect(autorizacao).not.toBeChecked();
    expect(screen.getByLabelText(/Incluir nome do formulário/)).not.toBeChecked();
  });
  it("apresenta falha ao salvar por toast, sem erro no fim do formulário nem sucesso", async () => {
    const erro = vi.spyOn(notificar, "erro");
    const sucesso = vi.spyOn(notificar, "sucesso");
    vi.stubGlobal(
      "fetch",
      vi.fn().mockResolvedValue(
        new Response(JSON.stringify({ erro: "Você não pode configurar esta organização." }), {
          status: 403,
        }),
      ),
    );
    render(
      <GerenciadorNotificacoes
        organizacaoId="org-a"
        nomeOrganizacao="Empresa A"
        emailInicial={null}
        whatsappInicial={null}
        historico={[]}
      />,
    );
    fireEvent.click(screen.getByRole("button", { name: "Salvar preferências" }));
    await waitFor(() => expect(erro).toHaveBeenCalledWith("Você não pode configurar esta organização."));
    const toast = screen.getByRole("alert");
    expect(toast).toHaveTextContent("Você não pode configurar esta organização.");
    expect(toast.closest("form")).toBeNull();
    expect(sucesso).not.toHaveBeenCalled();
  });
});
