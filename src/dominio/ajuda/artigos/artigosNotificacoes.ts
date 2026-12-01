import type { ArtigoAjuda } from "../tiposAjuda";

export const ARTIGOS_NOTIFICACOES: readonly ArtigoAjuda[] = [
  {
    id: "configurar-notificacoes-equipe",
    categoriaId: "agenda-solicitacoes",
    titulo: "Como configurar as notificações",
    resumo: "Configure os avisos à equipe e as confirmações por e-mail ao visitante.",
    tempoLeituraMinutos: 2,
    rotasRelacionadas: ["/painel/notificacoes", "/painel/solicitacoes", "/painel/agenda"],
    caminhoAcaoPainel: "/painel/notificacoes",
    rotuloAcaoPainel: "Abrir Notificações",
    palavrasChave: ["notificacoes", "alertas", "email", "e-mail", "whatsapp", "destinatario", "dados para retorno", "agenda"],
    passos: [
      {
        titulo: "Abra Notificações no menu",
        detalhe: "Os avisos à equipe e as confirmações ao visitante têm controles próprios. O e-mail de acesso à conta e os contatos públicos da vitrine não são preenchidos automaticamente como destinatários.",
      },
      {
        titulo: "Escolha o e-mail da equipe",
        detalhe: "Em E-mail para a equipe, ative os avisos e informe um único endereço. Ele recebe formulários enviados com a etapa Dados para retorno e reservas confirmadas pela Agenda. Responder para é opcional e define onde chegam as respostas às confirmações enviadas ao visitante.",
      },
      {
        titulo: "Escolha quais avisos receber no WhatsApp",
        detalhe: "Em WhatsApp para a equipe, ative formulários, reservas da Agenda ou ambos. Informe um único número com +, código do país e DDD, sem espaços, e confirme que o responsável autorizou os avisos. Trocar o número exige nova autorização.",
      },
      {
        titulo: "Escolha as confirmações ao visitante",
        detalhe: "Em E-mail para o visitante, controle separadamente os formulários com Dados para retorno e os agendamentos da Agenda. O formulário só gera confirmação se o visitante informar e-mail. A confirmação da Agenda inclui data, horário e código, com a logo publicada da empresa; sem logo válida, aparece o nome. Desativar o e-mail não impede a reserva nem altera os avisos à equipe.",
      },
      {
        titulo: "Salve as preferências",
        detalhe: "Salvar não envia uma mensagem de teste. O WhatsApp também depende da ativação pela plataforma e dos limites de envio. As opções da Agenda avisam sobre novas reservas confirmadas, sem lembretes, cancelamentos ou remarcações.",
      },
      {
        titulo: "Abra o registro pelo botão da mensagem",
        detalhe: "Ver solicitação e Ver agendamento levam ao registro correto no painel. Entre na conta que tem acesso à empresa para consultar os dados. Os avisos são enviados à equipe, não ao WhatsApp do visitante.",
      },
      {
        titulo: "Confira a entrega no Histórico do WhatsApp",
        detalhe: "Clique em Atualizar para ver o estado de cada aviso. Aceita pela Meta ainda não indica entrega; confira Entregue ou Lida. Bloqueios por limite preservam a solicitação e a reserva no painel. Se houver falha persistente, procure o suporte.",
      },
    ],
    dicas: [
      "Um formulário livre só com perguntas não gera solicitação nem alerta: o visitante precisa concluir um caminho com a etapa Dados para retorno.",
      "A opção Incluir nome do formulário mostra no WhatsApp o título que você cadastrou, como Pedido de orçamento. Use títulos sem nomes de pessoas ou informações de saúde. As respostas do visitante continuam no painel protegido.",
    ],
  },
  {
    id: "configurar-confirmacoes-visitante",
    categoriaId: "agenda-solicitacoes",
    titulo: "Como ativar ou desativar e-mails de confirmação ao visitante",
    resumo: "Controle separadamente a confirmação de formulários e de agendamentos da Agenda.",
    tempoLeituraMinutos: 2,
    rotasRelacionadas: ["/painel/notificacoes", "/painel/agenda"],
    caminhoAcaoPainel: "/painel/notificacoes",
    rotuloAcaoPainel: "Configurar confirmações",
    palavrasChave: ["confirmacao", "visitante", "cliente", "email", "e-mail", "agendamento", "formulario", "logo", "logotipo", "desativar"],
    passos: [
      {
        titulo: "Abra E-mail para o visitante em Notificações",
        detalhe: "Estas mensagens vão para quem enviou o formulário ou fez a reserva. Elas são independentes dos avisos à sua equipe.",
      },
      {
        titulo: "Escolha a confirmação dos formulários",
        detalhe: "Ative Formulários com Dados para retorno para confirmar o recebimento da solicitação. O envio acontece quando o visitante informa um e-mail nessa etapa.",
      },
      {
        titulo: "Escolha a confirmação dos agendamentos",
        detalhe: "Ative Agendamentos da Agenda para enviar data, horário e código da reserva ao visitante. Desligar esta opção não impede a reserva nem altera os avisos à equipe. Nas configurações antigas, esta confirmação permanece ligada até você alterá-la.",
      },
      {
        titulo: "Confira a logo na confirmação da Agenda",
        detalhe: "O e-mail de confirmação de agendamento usa a logo publicada da sua empresa. Para alterá-la, atualize o logotipo em Aparência e página e publique a alteração. Sem logo válida, o cabeçalho mostra o nome da empresa. O endereço de envio continua sendo o do Nexo Ativo.",
      },
      {
        titulo: "Salve para os próximos envios",
        detalhe: "As preferências valem para os próximos formulários e reservas. Salvar não reenvia confirmações antigas. Os e-mails dependem da cota disponível no plano; se não chegarem, confira também a pasta de spam.",
      },
    ],
  },
  {
    id: "acompanhar-entrega-notificacoes",
    categoriaId: "agenda-solicitacoes",
    titulo: "Como conferir se o aviso de WhatsApp foi entregue",
    resumo: "Consulte o histórico e saiba o que verificar quando uma mensagem não chega.",
    tempoLeituraMinutos: 2,
    rotasRelacionadas: ["/painel/notificacoes"],
    caminhoAcaoPainel: "/painel/notificacoes",
    rotuloAcaoPainel: "Ver histórico do WhatsApp",
    palavrasChave: ["historico", "whatsapp", "entrega", "nao chegou", "fila", "limite", "cota", "bloqueada", "falha"],
    passos: [
      {
        titulo: "Consulte Histórico do WhatsApp",
        detalhe: "Abra Notificações e clique em Atualizar para conferir os últimos avisos. O histórico mostra o destinatário, o tipo de registro e o estado do envio.",
      },
      {
        titulo: "Diferencie envio e entrega",
        detalhe: "Aguardando envio e Processando ainda não indicam entrega. Aceita pela Meta ou Enviada também não confirmam o recebimento; Entregue e Lida são as confirmações correspondentes.",
      },
      {
        titulo: "Se não houver aviso, confira a configuração",
        detalhe: "Verifique o tipo de aviso ativado, o número e a autorização do responsável. Para formulários, confirme que o visitante concluiu a etapa Dados para retorno. Reservas e solicitações anteriores à ativação não geram avisos retroativos.",
      },
      {
        titulo: "Se estiver bloqueado ou sem confirmação, peça ajuda",
        detalhe: "As cotas e suspensões de WhatsApp são controladas pela plataforma. Atingir o limite bloqueia o aviso, mas preserva a solicitação ou reserva no painel. Envios sem confirmação não são repetidos automaticamente para evitar duplicação; procure o suporte em caso de bloqueio ou falha persistente.",
      },
    ],
  },
];
