import type { ArtigoAjuda } from "../tiposAjuda";

export const ARTIGOS_ACERVOS: readonly ArtigoAjuda[] = [
  {
    id: "cadastrar-produtos-servicos",
    categoriaId: "acervos",
    titulo: "Como cadastrar seus Produtos ou Serviços",
    resumo: "Crie seu catálogo com fotos, preços e descrições fáceis de ler no celular.",
    tempoLeituraMinutos: 2,
    destaqueInicioRapido: true,
    rotasRelacionadas: ["/painel/produtos", "/painel/servicos"],
    caminhoAcaoPainel: "/painel/produtos",
    rotuloAcaoPainel: "Abrir Produtos",
    palavrasChave: ["produto", "produtos", "servico", "servicos", "preco", "valor", "catalogo", "duracao", "foto"],
    passos: [
      {
        titulo: "Escolha Produtos ou Serviços no menu",
        detalhe: "Use Produtos para itens físicos/digitais e Serviços para atendimentos com duração e valor.",
      },
      {
        titulo: "Clique para adicionar um novo item",
        detalhe: "Preencha nome, preço (ou deixe sob consulta) e uma descrição curta explicando o principal benefício.",
      },
      {
        titulo: "Adicione boas fotos",
        detalhe: "Cada serviço aceita até 20 fotos; cada produto, até 12. Use imagens que mostrem os detalhes antes de o cliente entrar em contato.",
      },
      {
        titulo: "Salve e verifique na vitrine",
        detalhe: "Use a opção de publicação rápida no topo se quiser ativar a seção direto na sua vitrine.",
      },
    ],
  },
  {
    id: "montar-portfolio-videos",
    categoriaId: "acervos",
    titulo: "Como montar seu Portfólio e adicionar Vídeos do YouTube",
    resumo: "Mostre trabalhos já feitos e incorpore vídeos do YouTube direto na sua página.",
    tempoLeituraMinutos: 2,
    rotasRelacionadas: ["/painel/portfolio", "/painel/videos"],
    caminhoAcaoPainel: "/painel/portfolio",
    rotuloAcaoPainel: "Abrir Portfólio",
    palavrasChave: ["portfolio", "projetos", "galeria", "antes e depois", "video", "videos", "youtube"],
    passos: [
      {
        titulo: "Para projetos em fotos, abra Portfólio",
        detalhe: "Cadastre cada trabalho com título, resumo curto e as melhores fotos do resultado.",
      },
      {
        titulo: "Para vídeos, abra Vídeos no menu",
        detalhe: "Copie o link do vídeo no YouTube e cole no formulário — ele já aparece pronto para assistir na vitrine.",
      },
      {
        titulo: "Escolha se quer mostrar ou ocultar o título",
        detalhe: "Na configuração da vitrine, você pode deixar os vídeos em destaque com visual limpo.",
      },
    ],
  },
  {
    id: "equipe-cartoes-digitais",
    categoriaId: "acervos",
    titulo: "Como criar perfis e cartões digitais da sua Equipe",
    resumo: "Cadastre profissionais para que cada um tenha seu próprio cartão digital compartilhável.",
    tempoLeituraMinutos: 2,
    rotasRelacionadas: ["/painel/equipe"],
    caminhoAcaoPainel: "/painel/equipe",
    rotuloAcaoPainel: "Abrir Equipe e cartões",
    palavrasChave: ["equipe", "profissional", "profissionais", "cartao", "cartao digital", "time", "vendedor"],
    passos: [
      {
        titulo: "Acesse Equipe e cartões no menu",
        detalhe: "Clique para cadastrar um novo profissional da sua empresa.",
      },
      {
        titulo: "Preencha foto, cargo e contatos",
        detalhe: "Adicione o WhatsApp e redes do profissional para que o cliente fale direto com ele.",
      },
      {
        titulo: "Compartilhe o cartão individual",
        detalhe: "Cada profissional ganha uma apresentação própria que pode ser enviada por link ou QR Code.",
      },
    ],
  },
  {
    id: "cardapio-digital",
    categoriaId: "acervos",
    titulo: "Como criar um Cardápio Digital (PDF ou imagens)",
    resumo: "Suba as páginas do seu cardápio para o cliente abrir em tela cheia no celular.",
    tempoLeituraMinutos: 2,
    rotasRelacionadas: ["/painel/experiencias"],
    caminhoAcaoPainel: "/painel/experiencias",
    rotuloAcaoPainel: "Abrir Experiências",
    palavrasChave: ["cardapio", "menu", "restaurante", "pdf", "paginas", "comida", "tabela de precos"],
    passos: [
      {
        titulo: "Adicione uma experiência do tipo Cardápio digital",
        detalhe: "Vá em Experiências interativas, crie um novo bloco e escolha Cardápio digital.",
      },
      {
        titulo: "Envie o arquivo PDF ou imagens das páginas",
        detalhe: "Você pode subir várias páginas e arrastar as miniaturas para deixar na ordem certa.",
      },
      {
        titulo: "Salve para publicar",
        detalhe: "Seu cardápio também fica acessível pelo endereço direto da sua vitrine com visual em tela cheia.",
      },
    ],
  },
];

