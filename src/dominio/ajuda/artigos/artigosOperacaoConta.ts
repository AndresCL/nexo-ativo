import type { ArtigoAjuda } from "../tiposAjuda";

export const ARTIGOS_OPERACAO_CONTA: readonly ArtigoAjuda[] = [
  {
    id: "divulgar-links-qr-codes",
    categoriaId: "divulgacao-metricas",
    titulo: "Como divulgar sua vitrine com Links e QR Codes",
    resumo: "Copie links prontos para redes sociais e baixe QR Codes para imprimir no balcão ou cartão.",
    tempoLeituraMinutos: 2,
    rotasRelacionadas: ["/painel/links", "/painel/qr-codes"],
    caminhoAcaoPainel: "/painel/links",
    rotuloAcaoPainel: "Abrir Links",
    palavrasChave: ["link", "links", "bio", "instagram", "qr", "qrcode", "qr code", "imprimir", "compartilhar", "divulgar"],
    passos: [
      {
        titulo: "Vá em Links no menu",
        detalhe: "Lá você encontra links prontos para copiar e colar na bio do Instagram, WhatsApp ou campanhas.",
      },
      {
        titulo: "Use QR Codes para materiais físicos",
        detalhe: "Acesse a central de QR Codes para baixar a imagem e colocar em balcões, mesas, embalagens ou cartões de visita.",
      },
      {
        titulo: "Acompanhe de onde vêm os acessos",
        detalhe: "Ao usar os links e QR Codes gerados pelo painel, o Desempenho mostra qual canal trouxe mais clientes.",
      },
    ],
  },
  {
    id: "entender-desempenho-relatorio-ia",
    categoriaId: "divulgacao-metricas",
    titulo: "Como ler seus resultados em Desempenho (e usar o Relatório IA)",
    resumo: "Veja quantas pessoas visitaram sua vitrine, onde clicaram e copie um resumo pronto para IA.",
    tempoLeituraMinutos: 2,
    rotasRelacionadas: ["/painel/desempenho"],
    caminhoAcaoPainel: "/painel/desempenho",
    rotuloAcaoPainel: "Abrir Desempenho",
    palavrasChave: ["desempenho", "metricas", "acessos", "cliques", "visitas", "grafico", "relatorio", "ia", "resultados"],
    passos: [
      {
        titulo: "Abra Desempenho no menu",
        detalhe: "Você verá o gráfico de acessos ao longo dos dias e os canais de onde os visitantes vieram.",
      },
      {
        titulo: "Descubra quais botões funcionam melhor",
        detalhe: "A seção de estatísticas por experiência mostra quais blocos receberam mais cliques.",
      },
      {
        titulo: "Use o botão Copiar relatório para IA",
        detalhe: "Clique para copiar seus números resumidos e cole no ChatGPT ou Gemini pedindo ideias de como vender mais.",
      },
    ],
  },
  {
    id: "plano-faturamento-implantacao",
    categoriaId: "conta-plano",
    titulo: "Como gerenciar seu Plano, cobranças e Implantação Assistida",
    resumo: "Veja seu plano atual, histórico de pagamentos ou peça ajuda para montar sua vitrine.",
    tempoLeituraMinutos: 2,
    rotasRelacionadas: ["/painel/assinatura"],
    caminhoAcaoPainel: "/painel/assinatura",
    rotuloAcaoPainel: "Abrir Plano e faturamento",
    palavrasChave: ["plano", "assinatura", "pagamento", "fatura", "cobranca", "boleto", "cartao", "cancelar", "implantacao"],
    passos: [
      {
        titulo: "Acesse Plano e faturamento no menu",
        detalhe: "No topo você confere o status do seu plano atual e a data do próximo ciclo.",
      },
      {
        titulo: "Consulte o histórico de cobranças",
        detalhe: "Role a página para ver faturas anteriores e status de pagamento.",
      },
      {
        titulo: "Precisa de ajuda para montar tudo?",
        detalhe: "Confira a opção de Implantação Assistida caso queira apoio para deixar sua vitrine pronta.",
      },
    ],
  },
  {
    id: "gerenciar-conta-senha",
    categoriaId: "conta-plano",
    titulo: "Como alterar seu perfil, senha ou encerrar a conta",
    resumo: "Atualize seus dados de acesso com segurança direto pela área Minha conta.",
    tempoLeituraMinutos: 1,
    rotasRelacionadas: ["/painel/conta"],
    caminhoAcaoPainel: "/painel/conta",
    rotuloAcaoPainel: "Abrir Minha conta",
    palavrasChave: ["conta", "perfil", "senha", "alterar senha", "sair", "logout", "excluir conta", "email"],
    passos: [
      {
        titulo: "Clique no seu nome no rodapé do menu",
        detalhe: "Isso abre a tela Minha conta com seus dados cadastrais.",
      },
      {
        titulo: "Atualize nome ou altere sua senha",
        detalhe: "Preencha os campos desejados e clique em salvar.",
      },
      {
        titulo: "Para sair ou encerrar a conta",
        detalhe: "Você pode encerrar a sessão com segurança ou gerenciar a exclusão definitiva na área de segurança.",
      },
    ],
  },
];

