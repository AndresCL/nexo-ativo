import type { ConfiguracaoAgendaOrganizacao } from "../../src/dominio/agenda/tiposAgenda";

export const ID_ORG_CASA_DIGITAL = "org-casa-digital";
export const SLUG_CASA_DIGITAL = "casadigital";

export interface ServicoCasaDigital {
  readonly id: string;
  readonly organizacaoId: string;
  readonly nome: string;
  readonly resumo: string;
  readonly categoria: string;
  readonly rotuloPrecoOpcional?: string;
  readonly prazoOuDuracao: string;
  readonly urlImagemOpcional?: string;
  readonly ordemExibicao: number;
  readonly ativo: boolean;
  readonly atualizadoEmIso: string;
}

export function criarDadosOrganizacaoCasaDigital(agoraIso: string) {
  return {
    id: ID_ORG_CASA_DIGITAL,
    nome: "Casa Digital",
    identificadorPublico: SLUG_CASA_DIGITAL,
    segmentoAtividade: "Agência de Marketing Digital e Produtora Audiovisual",
    situacao: "ativa",
    criadoEmIso: agoraIso,
    atualizadoEmIso: agoraIso,
    endereco: "Cabo Frio - RJ",
    complementoEndereco: "Atendimento Brasil, Europa e Estados Unidos",
    telefoneWhatsapp: "(22) 99945-6735",
    emailContato: "casadigitalvendas@gmail.com",
    logoUrl:
      "http://localhost:9199/v0/b/demo-fluxo.appspot.com/o/organizacoes%2Forg-casa-digital%2Fimagens%2Flogo.webp?alt=media",
    faviconUrl: "https://casadigital.net.br/wp-content/uploads/2023/09/CD-favicon.webp",
    resumoDireitosPlano: {
      planoCodigo: "avaliacao_inicial",
      situacaoAssinatura: "ativa",
      limiteProfissionaisAtivos: 6,
      limiteEnviosEmailMensal: 100,
      permitePublicacaoPublica: true,
    },
  };
}

export function criarIdentificadorPublicoCasaDigital(agoraIso: string) {
  return {
    organizacaoId: ID_ORG_CASA_DIGITAL,
    situacao: "ativo",
    criadoEmIso: agoraIso,
  };
}

export function criarServicosPrincipaisCasaDigital(agoraIso: string): ServicoCasaDigital[] {
  return [
    {
      id: "srv-casa-digital-1",
      organizacaoId: ID_ORG_CASA_DIGITAL,
      nome: "Gestão de Redes Sociais",
      resumo:
        "Criação e desenvolvimento de marketing estratégico para seu negócio, gerando conteúdo de valor e relacionamento com seus consumidores.",
      categoria: "Marketing Digital",
      rotuloPrecoOpcional: "Sob consulta",
      prazoOuDuracao: "Mensal",
      urlImagemOpcional:
        "http://localhost:9199/v0/b/demo-fluxo.appspot.com/o/organizacoes%2Forg-casa-digital%2Fimagens%2Fservico-1.jpeg?alt=media",
      ordemExibicao: 1,
      ativo: true,
      atualizadoEmIso: agoraIso,
    },
    {
      id: "srv-casa-digital-2",
      organizacaoId: ID_ORG_CASA_DIGITAL,
      nome: "Produtora Audiovisual",
      resumo:
        "Vídeos institucionais, explicativos, motion graphics, propagandas e filmagens com drone com equipamentos de alta qualidade.",
      categoria: "Audiovisual",
      rotuloPrecoOpcional: "Sob orçamento",
      prazoOuDuracao: "Por projeto",
      urlImagemOpcional:
        "http://localhost:9199/v0/b/demo-fluxo.appspot.com/o/organizacoes%2Forg-casa-digital%2Fimagens%2Fservico-2.jpeg?alt=media",
      ordemExibicao: 2,
      ativo: true,
      atualizadoEmIso: agoraIso,
    },
    {
      id: "srv-casa-digital-3",
      organizacaoId: ID_ORG_CASA_DIGITAL,
      nome: "Tráfego Pago",
      resumo:
        "Planejamento, publicação, gerenciamento de anúncios, otimização diária das campanhas e relatórios semanais focados em vendas.",
      categoria: "Performance",
      rotuloPrecoOpcional: "Sob consulta",
      prazoOuDuracao: "Mensal",
      urlImagemOpcional:
        "http://localhost:9199/v0/b/demo-fluxo.appspot.com/o/organizacoes%2Forg-casa-digital%2Fimagens%2Fservico-3.jpeg?alt=media",
      ordemExibicao: 3,
      ativo: true,
      atualizadoEmIso: agoraIso,
    },
    {
      id: "srv-casa-digital-4",
      organizacaoId: ID_ORG_CASA_DIGITAL,
      nome: "Inteligência Artificial",
      resumo:
        "Soluções de IA para automatizar seu atendimento, otimizar processos internos e criar experiências personalizadas que aumentam a conversão.",
      categoria: "Automação & IA",
      rotuloPrecoOpcional: "Sob orçamento",
      prazoOuDuracao: "Por projeto",
      urlImagemOpcional:
        "http://localhost:9199/v0/b/demo-fluxo.appspot.com/o/organizacoes%2Forg-casa-digital%2Fimagens%2Fservico-4.jpeg?alt=media",
      ordemExibicao: 4,
      ativo: true,
      atualizadoEmIso: agoraIso,
    },
    {
      id: "srv-casa-digital-5",
      organizacaoId: ID_ORG_CASA_DIGITAL,
      nome: "Manual de Marca",
      resumo:
        "Criação de logotipo exclusivo e identidade visual profissional para consolidar a presença da sua empresa.",
      categoria: "Branding",
      rotuloPrecoOpcional: "Sob orçamento",
      prazoOuDuracao: "Por projeto",
      urlImagemOpcional:
        "http://localhost:9199/v0/b/demo-fluxo.appspot.com/o/organizacoes%2Forg-casa-digital%2Fimagens%2Fservico-5.jpeg?alt=media",
      ordemExibicao: 5,
      ativo: true,
      atualizadoEmIso: agoraIso,
    },
  ];
}

function gerarDatasAbertasProximosDias(dias: number) {
  const datasAbertas: Record<string, Array<{ inicio: string; fim: string }>> = {};
  const hoje = new Date();

  for (let i = 0; i < dias; i++) {
    const data = new Date(hoje);
    data.setDate(hoje.getDate() + i);
    const diaSemana = data.getDay();

    if (diaSemana === 0 || diaSemana === 6) continue;

    const iso = data.toISOString().slice(0, 10);
    datasAbertas[iso] = [
      { inicio: "09:00", fim: "12:00" },
      { inicio: "14:00", fim: "18:00" },
    ];
  }

  return datasAbertas;
}

export function criarConfiguracaoAgendaCasaDigital(
  agoraIso: string,
): ConfiguracaoAgendaOrganizacao {
  return {
    organizacaoId: ID_ORG_CASA_DIGITAL,
    ativo: true,
    fusoHorario: "America/Sao_Paulo",
    duracaoSlotMinutos: 30,
    intervaloEntreSlotsMinutos: 0,
    antecedenciaMinimaHoras: 2,
    janelaMaximaDias: 60,
    datasAbertas: gerarDatasAbertasProximosDias(30),
    horarioPadraoAplicacaoRapida: [
      { inicio: "09:00", fim: "12:00" },
      { inicio: "14:00", fim: "18:00" },
    ],
    atualizadoEmIso: agoraIso,
  };
}

export function criarConfiguracaoPaginaCasaDigital(agoraIso: string) {
  return {
    organizacaoId: ID_ORG_CASA_DIGITAL,
    paletaId: "titanio_onix",
    tipografiaId: "contemporaneo_minimalista",
    composicaoVisual: "imersivo",
    modoColecaoAcervo: "imersivo_tela_cheia",
    midiaFundo: {
      tipo: "imagem",
      urlPrincipal:
        "http://localhost:9199/v0/b/demo-fluxo.appspot.com/o/organizacoes%2Forg-casa-digital%2Fimagens%2Ffundo-topo.webp?alt=media",
      textoAlternativo: "Casa Digital - Agência de Marketing Digital e Produtora Audiovisual",
      pontoFocalDesktop: { xPercentual: 50, yPercentual: 50 },
      intensidadeVeloEscuro: "equilibrado",
    },
    identidade: {
      nomeExibicao: "Casa Digital",
      mostrarNomeExibicao: true,
      subtituloCurto: "Publicidade, Propaganda & Produtora Audiovisual",
      mostrarSubtituloCurto: true,
      cidadeEstado: "Cabo Frio · RJ · Brasil, Europa e EUA",
      celularOpcional: "(22) 99945-6735",
      horarioFuncionamentoOpcional: "Seg a Sex 09h - 18h",
    },
    chamadaEditorial: {
      sobretituloOpcional: "PUBLICIDADE E PROPAGANDA",
      tituloPrincipal:
        "Gestão de Mídias Sociais, Tráfego Pago, Produtora Audiovisual e Inteligência Artificial.",
      descricaoCurta:
        "Mais de 100 clientes atendidos entre Brasil, Europa e Estados Unidos. Estratégias e campanhas para aumentar o faturamento do seu negócio.",
      rotuloCta: "Falar com um especialista",
      fluxoId: "exp-marketing-casa-digital",
    },
    acoesPrincipais: [],
    chamadasEditoriaisAdicionais: [],
    obrasDestaqueGaleria: [],
    redesSociais: [
      {
        id: "rede-instagram",
        rede: "instagram",
        url: "https://www.instagram.com/casaadigital/",
      },
      {
        id: "rede-youtube",
        rede: "youtube",
        url: "https://www.youtube.com/@AlinePradoo/",
      },
      {
        id: "rede-whatsapp",
        rede: "whatsapp",
        url: "https://wa.me/5522999456735?text=Ol%C3%A1,%20vim%20pelo%20site%20da%20Casa%20Digital!",
      },
      {
        id: "rede-site",
        rede: "site",
        url: "https://casadigital.net.br/",
      },
    ],
    seo: {
      tituloPagina: "Casa Digital | Marketing Digital e Produtora Audiovisual",
      descricaoMeta:
        "Agência de Marketing Digital e Produtora Audiovisual em Cabo Frio. Gestão de Mídias Sociais, Tráfego Pago, IA e Manual de Marca.",
    },
    atualizadoEmIso: agoraIso,
  };
}

export function criarPaginaPublicadaCasaDigital(agoraIso: string) {
  return {
    ...criarConfiguracaoPaginaCasaDigital(agoraIso),
    identificadorPublico: SLUG_CASA_DIGITAL,
    publicado: true,
    paginaAtiva: true,
    versaoPublicada: 1,
  };
}

export function criarVideosYoutubeCasaDigital(agoraIso: string) {
  return {
    organizacaoId: ID_ORG_CASA_DIGITAL,
    videos: [
      {
        id: "vid-casa-digital-1",
        titulo: "Produtora Casa Digital — Institucional 1",
        url: "https://www.youtube.com/watch?v=IPd8uqsuQdY",
        ordemExibicao: 1,
        ativo: true,
      },
      {
        id: "vid-casa-digital-2",
        titulo: "Produtora Casa Digital — Institucional 2",
        url: "https://www.youtube.com/watch?v=agwT-b9VSW0",
        ordemExibicao: 2,
        ativo: true,
      },
      {
        id: "vid-casa-digital-3",
        titulo: "Produtora Casa Digital — Institucional 3",
        url: "https://www.youtube.com/watch?v=zS9lg7KY9rI",
        ordemExibicao: 3,
        ativo: true,
      },
    ],
    atualizadoEmIso: agoraIso,
  };
}

export function criarExperienciasCasaDigital(agoraIso: string) {
  return [
    {
      id: "exp-marketing-casa-digital",
      organizacaoId: ID_ORG_CASA_DIGITAL,
      tipoAcao: "microfluxo",
      titulo: "Diagnóstico de Marketing Digital",
      descricao:
        "Conte sobre o seu negócio para receber uma proposta personalizada de Redes Sociais, Tráfego Pago, IA ou Marca.",
      rotuloBotaoOpcional: "Solicitar diagnóstico",
      etapaInicialId: "etapa-servico",
      etapas: [
        {
          id: "etapa-servico",
          tipoEtapa: "etapa_livre",
          obrigatoria: true,
          proximaEtapaPadraoId: "etapa-contato",
          titulo: "Qual solução você procura?",
          blocos: [
            {
              id: "bloco-servico",
              tipo: "campo",
              campo: {
                id: "campo-servico",
                rotulo: "Solução de interesse",
                tipo: "selecao_unica",
                obrigatorio: true,
                opcoesCustomizadas: [
                  "Gestão de Redes Sociais",
                  "Tráfego Pago",
                  "Inteligência Artificial",
                  "Manual de Marca",
                  "Pacote Completo",
                ],
              },
            },
          ],
        },
        {
          id: "etapa-contato",
          tipoEtapa: "coleta_contato",
          obrigatoria: true,
          titulo: "Seus dados para contato",
          blocos: [
            {
              id: "bloco-nome",
              tipo: "campo",
              finalidade: "nomeCompleto",
              campo: {
                id: "campo-nome",
                rotulo: "Nome Completo",
                tipo: "texto_curto",
                obrigatorio: true,
              },
            },
            {
              id: "bloco-whatsapp",
              tipo: "campo",
              finalidade: "telefoneOuWhatsapp",
              campo: {
                id: "campo-whatsapp",
                rotulo: "DDD + WhatsApp",
                tipo: "telefone",
                obrigatorio: true,
              },
            },
            {
              id: "bloco-email",
              tipo: "campo",
              finalidade: "email",
              campo: {
                id: "campo-email",
                rotulo: "E-mail",
                tipo: "email",
                obrigatorio: true,
              },
            },
            {
              id: "bloco-mensagem",
              tipo: "campo",
              finalidade: "mensagemAdicional",
              campo: {
                id: "campo-mensagem",
                rotulo: "Mensagem",
                tipo: "texto_longo",
                obrigatorio: false,
              },
            },
          ],
        },
      ],
      ordemExibicao: 1,
      ativo: true,
      atualizadoEmIso: agoraIso,
    },
    {
      id: "exp-produtora-casa-digital",
      organizacaoId: ID_ORG_CASA_DIGITAL,
      tipoAcao: "microfluxo",
      titulo: "Orçamento de Produtora Audiovisual",
      descricao:
        "Vídeos institucionais, explicativos, motion graphics, propagandas e filmagens com drone.",
      rotuloBotaoOpcional: "Orçar vídeo",
      etapaInicialId: "etapa-tipo-video",
      etapas: [
        {
          id: "etapa-tipo-video",
          tipoEtapa: "etapa_livre",
          obrigatoria: true,
          proximaEtapaPadraoId: "etapa-contato-video",
          titulo: "Que tipo de vídeo você precisa?",
          blocos: [
            {
              id: "bloco-tipo-video",
              tipo: "campo",
              campo: {
                id: "campo-tipo-video",
                rotulo: "Tipo de produção",
                tipo: "selecao_unica",
                obrigatorio: true,
                opcoesCustomizadas: [
                  "Vídeo Institucional",
                  "Vídeo Explicativo / Motion Graphics",
                  "Propaganda / Comercial",
                  "Filmagem com Drone",
                ],
              },
            },
          ],
        },
        {
          id: "etapa-contato-video",
          tipoEtapa: "coleta_contato",
          obrigatoria: true,
          titulo: "Fale sobre o seu projeto",
          blocos: [
            {
              id: "bloco-nome-video",
              tipo: "campo",
              finalidade: "nomeCompleto",
              campo: {
                id: "campo-nome-video",
                rotulo: "Nome Completo",
                tipo: "texto_curto",
                obrigatorio: true,
              },
            },
            {
              id: "bloco-whatsapp-video",
              tipo: "campo",
              finalidade: "telefoneOuWhatsapp",
              campo: {
                id: "campo-whatsapp-video",
                rotulo: "DDD + WhatsApp",
                tipo: "telefone",
                obrigatorio: true,
              },
            },
            {
              id: "bloco-mensagem-video",
              tipo: "campo",
              finalidade: "mensagemAdicional",
              campo: {
                id: "campo-mensagem-video",
                rotulo: "Detalhes do projeto",
                tipo: "texto_longo",
                obrigatorio: false,
              },
            },
          ],
        },
      ],
      ordemExibicao: 2,
      ativo: true,
      atualizadoEmIso: agoraIso,
    },
    {
      id: "exp-agenda-casa-digital",
      organizacaoId: ID_ORG_CASA_DIGITAL,
      tipoAcao: "agenda",
      titulo: "Agendar Reunião com Especialista",
      descricao: "Escolha o melhor dia e horário para conversarmos sobre o seu projeto.",
      rotuloBotaoOpcional: "Agendar horário",
      etapas: [],
      ordemExibicao: 3,
      ativo: true,
      atualizadoEmIso: agoraIso,
    },
    {
      id: "exp-contato-casa-digital",
      organizacaoId: ID_ORG_CASA_DIGITAL,
      tipoAcao: "microfluxo",
      titulo: "Fale Conosco",
      descricao: "Preencha o formulário e entraremos em contato em breve.",
      rotuloBotaoOpcional: "Solicitar contato",
      etapaInicialId: "etapa-fale-conosco",
      etapas: [
        {
          id: "etapa-fale-conosco",
          tipoEtapa: "coleta_contato",
          obrigatoria: true,
          titulo: "Preencha seus dados",
          blocos: [
            {
              id: "bloco-fc-nome",
              tipo: "campo",
              finalidade: "nomeCompleto",
              campo: {
                id: "campo-fc-nome",
                rotulo: "Nome Completo",
                tipo: "texto_curto",
                obrigatorio: true,
              },
            },
            {
              id: "bloco-fc-whatsapp",
              tipo: "campo",
              finalidade: "telefoneOuWhatsapp",
              campo: {
                id: "campo-fc-whatsapp",
                rotulo: "DDD + WhatsApp",
                tipo: "telefone",
                obrigatorio: true,
              },
            },
            {
              id: "bloco-fc-email",
              tipo: "campo",
              finalidade: "email",
              campo: {
                id: "campo-fc-email",
                rotulo: "Email",
                tipo: "email",
                obrigatorio: true,
              },
            },
            {
              id: "bloco-fc-mensagem",
              tipo: "campo",
              finalidade: "mensagemAdicional",
              campo: {
                id: "campo-fc-mensagem",
                rotulo: "Mensagem",
                tipo: "texto_longo",
                obrigatorio: false,
              },
            },
          ],
        },
      ],
      ordemExibicao: 4,
      ativo: true,
      atualizadoEmIso: agoraIso,
    },
  ];
}

