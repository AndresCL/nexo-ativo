import type { ArtigoAjuda } from "../tiposAjuda";

export const ARTIGOS_EXPERIENCIAS_AGENDA: readonly ArtigoAjuda[] = [
  {
    id: "adicionar-botoes-whatsapp-pix-links",
    categoriaId: "experiencias",
    titulo: "Como colocar botões de WhatsApp, Telefone, Pix e Links",
    resumo: "Adicione botões de ação rápida e organize a ordem dos blocos da sua vitrine.",
    tempoLeituraMinutos: 2,
    destaqueInicioRapido: true,
    rotasRelacionadas: ["/painel/experiencias"],
    caminhoAcaoPainel: "/painel/experiencias",
    rotuloAcaoPainel: "Abrir Experiências",
    palavrasChave: ["whatsapp", "telefone", "ligar", "pix", "link", "botao", "botoes", "post", "novidade", "ordem", "arrastar"],
    passos: [
      {
        titulo: "Entre em Experiências interativas",
        detalhe: "Aqui você controla todos os cartões e botões que aparecem na sua página pública.",
      },
      {
        titulo: "Clique para adicionar uma nova experiência",
        detalhe: "Escolha o tipo desejado: WhatsApp (com mensagem pronta), Telefone, Link externo, Publicação/Post ou Pix.",
      },
      {
        titulo: "Personalize destaque e largura",
        detalhe: "Você pode deixar o botão principal mais largo ou destacado para chamar mais atenção.",
      },
      {
        titulo: "Arraste para mudar a ordem",
        detalhe: "Segure e arraste os blocos na lista para colocar o mais importante no topo da vitrine.",
      },
    ],
    dicas: [
      "No botão de WhatsApp, escreva uma mensagem pronta (ex.: 'Olá, vim pela sua página!') para facilitar o primeiro contato.",
    ],
  },
  {
    id: "criar-percurso-guiado",
    categoriaId: "experiencias",
    titulo: "Como criar um questionário automático (Percurso guiado)",
    resumo: "Faça perguntas rápidas para entender o que o cliente precisa antes de atender.",
    tempoLeituraMinutos: 3,
    rotasRelacionadas: ["/painel/experiencias"],
    caminhoAcaoPainel: "/painel/experiencias",
    rotuloAcaoPainel: "Criar Percurso guiado",
    palavrasChave: ["percurso", "microfluxo", "questionario", "formulario", "perguntas", "orcamento", "qualificar", "fluxo"],
    passos: [
      {
        titulo: "Crie uma experiência do tipo Percurso guiado",
        detalhe: "Em Experiências interativas, clique em adicionar e escolha Percurso guiado.",
      },
      {
        titulo: "Monte as etapas no editor visual",
        detalhe: "Comece pelo bloco Início, adicione perguntas simples (ex.: qual serviço procura?) e conecte até a Conclusão.",
      },
      {
        titulo: "Adicione Dados para retorno para receber solicitações",
        detalhe: "Inclua uma etapa com o modelo Dados para retorno no caminho que o visitante deve concluir. Ela coleta o contato e permite registrar a solicitação. Perguntas livres ou campos avulsos de telefone e e-mail não substituem esse modelo.",
      },
      {
        titulo: "Teste na prévia antes de divulgar",
        detalhe: "Clique no bloco na prévia para percorrer as perguntas como se fosse um cliente.",
      },
    ],
    dicas: [
      "Quanto menos perguntas, mais clientes chegam até o final. Comece com 2 ou 3 perguntas objetivas.",
      "Para receber alertas do formulário por e-mail ou WhatsApp, configure os canais em Notificações. A solicitação só é registrada quando o visitante conclui um caminho com Dados para retorno.",
    ],
  },
  {
    id: "configurar-agenda-horarios",
    categoriaId: "agenda-solicitacoes",
    titulo: "Como configurar sua Agenda e receber reservas",
    resumo: "Defina seus dias e horários livres para o cliente agendar direto pela vitrine.",
    tempoLeituraMinutos: 2,
    rotasRelacionadas: ["/painel/agenda"],
    caminhoAcaoPainel: "/painel/agenda",
    rotuloAcaoPainel: "Abrir Agenda",
    palavrasChave: ["agenda", "agendamento", "horario", "horarios", "reserva", "reservas", "disponibilidade", "marcar"],
    passos: [
      {
        titulo: "Abra Agenda no menu lateral",
        detalhe: "Na aba Disponibilidade, abra as datas em que você atende no calendário. Você também pode abrir os dias úteis ou sábados do mês de uma vez.",
      },
      {
        titulo: "Defina suas faixas de horário",
        detalhe: "Informe início e fim do atendimento de cada dia, ajuste a duração das reservas e clique em Salvar disponibilidade. Você pode criar mais de uma faixa, como manhã e tarde.",
      },
      {
        titulo: "Ative o bloco de Agenda na vitrine",
        detalhe: "Em Experiências interativas, adicione ou ative a experiência de Agenda para os clientes verem os horários.",
      },
      {
        titulo: "Acompanhe as reservas confirmadas",
        detalhe: "Todas as marcações aparecem organizadas na aba de reservas e avisam com uma bolinha no menu.",
      },
      {
        titulo: "Escolha os avisos e a confirmação ao visitante",
        detalhe: "Em Notificações, configure os avisos à equipe por e-mail ou WhatsApp. Em E-mail para o visitante, ative ou desative a confirmação dos agendamentos da Agenda. Desativá-la não impede a reserva.",
      },
    ],
  },
  {
    id: "gerenciar-solicitacoes-kanban",
    categoriaId: "agenda-solicitacoes",
    titulo: "Como acompanhar pedidos e orçamentos em Solicitações",
    resumo: "Organize cada cliente que entrou em contato, veja as respostas e exporte quando precisar.",
    tempoLeituraMinutos: 2,
    rotasRelacionadas: ["/painel/solicitacoes"],
    caminhoAcaoPainel: "/painel/solicitacoes",
    rotuloAcaoPainel: "Abrir Solicitações",
    palavrasChave: ["solicitacoes", "pedidos", "leads", "clientes", "kanban", "orcamento", "exportar", "respostas"],
    passos: [
      {
        titulo: "Acesse Solicitações no menu",
        detalhe: "As solicitações chegam quando o visitante conclui um caminho com a etapa Dados para retorno. Formulários sem esse modelo não geram pedidos neste quadro.",
      },
      {
        titulo: "Clique no cartão para ler as respostas",
        detalhe: "Você vê nome, contato e todas as respostas que o cliente deu antes de chamar.",
      },
      {
        titulo: "Mova os cartões conforme o atendimento",
        detalhe: "Atualize o status do pedido para saber exatamente quem ainda falta responder e quem já fechou.",
      },
      {
        titulo: "Exporte seus contatos se precisar",
        detalhe: "Use o botão de exportação no topo da tela para baixar a lista de solicitações.",
      },
      {
        titulo: "Configure os avisos em Notificações",
        detalhe: "Escolha um e-mail e um WhatsApp para a equipe e controle separadamente a confirmação por e-mail ao visitante. O e-mail de acesso à conta não define esses destinatários.",
      },
    ],
  },
];

