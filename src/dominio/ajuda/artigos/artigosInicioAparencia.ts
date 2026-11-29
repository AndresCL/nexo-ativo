import type { ArtigoAjuda } from "../tiposAjuda";

export const ARTIGOS_INICIO_APARENCIA: readonly ArtigoAjuda[] = [
  {
    id: "como-funciona-nexo-ativo",
    categoriaId: "primeiros-passos",
    titulo: "Como funciona o Nexo Ativo (Painel vs. Vitrine)",
    resumo: "Entenda em 1 minuto a diferença entre o lugar onde você edita e a página que seus clientes veem.",
    tempoLeituraMinutos: 1,
    destaqueInicioRapido: true,
    rotasRelacionadas: ["/painel"],
    caminhoAcaoPainel: "/painel",
    rotuloAcaoPainel: "Ir para Visão geral",
    palavrasChave: ["começar", "inicio", "vitrine", "site", "pagina", "painel", "como usar"],
    passos: [
      {
        titulo: "O Painel é só seu",
        detalhe: "Aqui você cadastra produtos, horários, fotos e vê os pedidos que chegam. Seus clientes não têm acesso a esta área.",
      },
      {
        titulo: "A Vitrine é o link que você divulga",
        detalhe: "Tudo o que você publica aparece na sua página pública (ex.: bio do Instagram, WhatsApp ou QR Code no balcão).",
      },
      {
        titulo: "Salve e publique para atualizar",
        detalhe: "Sempre que fizer uma alteração importante, verifique na Visão geral se existe alguma pendência de publicação.",
      },
    ],
    dicas: [
      "As bolinhas vermelhas no menu avisam quando chegou uma nova solicitação ou agendamento confirmado.",
    ],
  },
  {
    id: "colocar-vitrine-no-ar",
    categoriaId: "primeiros-passos",
    titulo: "Como colocar sua vitrine no ar em 4 passos",
    resumo: "Roteiro rápido para deixar sua página pronta e compartilhar com clientes hoje mesmo.",
    tempoLeituraMinutos: 2,
    destaqueInicioRapido: true,
    rotasRelacionadas: ["/painel"],
    caminhoAcaoPainel: "/painel",
    rotuloAcaoPainel: "Abrir Visão geral",
    palavrasChave: ["publicar", "ativar", "onboarding", "pendencia", "no ar", "primeiro acesso"],
    passos: [
      {
        titulo: "Configure o visual básico",
        detalhe: "Vá em Aparência e página, adicione o nome da sua empresa, seu logotipo e uma foto de capa bonita.",
      },
      {
        titulo: "Adicione o que você oferece",
        detalhe: "Cadastre ao menos alguns itens em Produtos, Serviços, Portfólio ou Cardápio digital.",
      },
      {
        titulo: "Coloque seus botões de contato",
        detalhe: "Em Experiências interativas, adicione seu WhatsApp, Telefone ou Agenda para o cliente falar com você com 1 toque.",
      },
      {
        titulo: "Clique em Publicar e copie seu link",
        detalhe: "Na Visão geral, clique para publicar sua vitrine. Depois vá em Links e copie o endereço para colocar na bio do Instagram.",
      },
    ],
  },
  {
    id: "personalizar-aparencia-capa",
    categoriaId: "aparencia",
    titulo: "Como deixar sua página com a cara da sua marca",
    resumo: "Troque logo, cores, texto principal e ajuste o enquadramento da foto de capa.",
    tempoLeituraMinutos: 2,
    destaqueInicioRapido: true,
    rotasRelacionadas: ["/painel/aparencia"],
    caminhoAcaoPainel: "/painel/aparencia",
    rotuloAcaoPainel: "Abrir Aparência e página",
    palavrasChave: ["logo", "logotipo", "cor", "cores", "capa", "foto", "imagem", "ponto focal", "degrade", "enquadramento", "celular"],
    passos: [
      {
        titulo: "Abra Aparência e página no menu",
        detalhe: "Você verá os campos de edição de um lado e uma prévia de celular mostrando como fica ao vivo.",
      },
      {
        titulo: "Envie logotipo e imagem de capa",
        detalhe: "Clique no campo de upload para escolher a foto no seu celular ou computador.",
      },
      {
        titulo: "Ajuste o ponto focal e o degradê",
        detalhe: "Se a foto cortar o rosto ou produto, clique no seletor de ponto focal para centralizar a parte mais importante.",
      },
      {
        titulo: "Escreva uma chamada curta e clara",
        detalhe: "No título e subtítulo, diga em uma frase o que você faz e para quem.",
      },
      {
        titulo: "Confira no modo celular e salve",
        detalhe: "No celular, use o botão de alternar entre Editor e Prévia para ver o resultado antes de salvar.",
      },
    ],
    dicas: [
      "Fotos claras e bem iluminadas passam muito mais confiança do que textos longos.",
    ],
  },
  {
    id: "conectar-avaliacoes-google",
    categoriaId: "aparencia",
    titulo: "Como mostrar suas avaliações do Google na vitrine",
    resumo: "Exiba sua nota e comentários reais do Google Meu Negócio para aumentar a confiança.",
    tempoLeituraMinutos: 1,
    rotasRelacionadas: ["/painel/aparencia"],
    caminhoAcaoPainel: "/painel/aparencia",
    rotuloAcaoPainel: "Configurar Avaliações",
    palavrasChave: ["google", "avaliacoes", "estrelas", "nota", "reviews", "comentarios", "meu negocio"],
    passos: [
      {
        titulo: "Acesse Aparência e página",
        detalhe: "Role até a seção de Avaliações do Google.",
      },
      {
        titulo: "Busque o nome do seu estabelecimento",
        detalhe: "Digite o nome exatamente como aparece no Google Maps e selecione a opção correta na lista.",
      },
      {
        titulo: "Salve as alterações",
        detalhe: "Sua nota em estrelas passará a aparecer na sua vitrine pública.",
      },
    ],
  },
];

