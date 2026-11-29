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
        titulo: "Configure o que acontece no final",
        detalhe: "Na etapa de Conclusão, você pode pedir o contato do cliente e registrar o pedido automaticamente em Solicitações.",
      },
      {
        titulo: "Teste na prévia antes de divulgar",
        detalhe: "Clique no bloco na prévia para percorrer as perguntas como se fosse um cliente.",
      },
    ],
    dicas: [
      "Quanto menos perguntas, mais clientes chegam até o final. Comece com 2 ou 3 perguntas objetivas.",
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
        detalhe: "Acesse a aba de disponibilidade para configurar os dias da semana em que você atende.",
      },
      {
        titulo: "Defina suas faixas de horário",
        detalhe: "Informe hora de início e fim (você pode criar mais de uma faixa no mesmo dia, como manhã e tarde).",
      },
      {
        titulo: "Ative o bloco de Agenda na vitrine",
        detalhe: "Em Experiências interativas, adicione ou ative a experiência de Agenda para os clientes verem os horários.",
      },
      {
        titulo: "Acompanhe as reservas confirmadas",
        detalhe: "Todas as marcações aparecem organizadas na aba de reservas e avisam com uma bolinha no menu.",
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
        detalhe: "Os pedidos enviados pelos seus percursos guiados chegam automaticamente na primeira coluna.",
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
    ],
  },
];

