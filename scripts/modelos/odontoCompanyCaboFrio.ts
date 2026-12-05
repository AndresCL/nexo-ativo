import type { ConfiguracaoAgendaOrganizacao } from "../../src/dominio/agenda/tiposAgenda";

export const ID_ORG_ODONTO_CABO_FRIO = "org-odontocompany-cabo-frio";
export const SLUG_ODONTO_CABO_FRIO = "odontocompany-cabo-frio";

export interface ServicoOdontoDemo {
  readonly id: string;
  readonly organizacaoId: string;
  readonly nome: string;
  readonly resumo: string;
  readonly categoria: string;
  readonly rotuloPrecoOpcional?: string;
  readonly prazoOuDuracao: string;
  readonly ordemExibicao: number;
  readonly ativo: boolean;
  readonly atualizadoEmIso: string;
}

export function criarDadosOrganizacaoOdontoCaboFrio(agoraIso: string) {
  return {
    id: ID_ORG_ODONTO_CABO_FRIO,
    nome: "OdontoCompany Cabo Frio",
    identificadorPublico: SLUG_ODONTO_CABO_FRIO,
    segmentoAtividade: "Clínica Odontológica",
    situacao: "ativa",
    criadoEmIso: agoraIso,
    atualizadoEmIso: agoraIso,
    endereco: "Av. Ézio Cardoso da Fonseca - Jardim Esperança, Cabo Frio - RJ, 28920-050",
    complementoEndereco: "Center - Hope Garden · Plus Code 5X6F+76",
    telefoneWhatsapp: "(22) 99900-0486",
    googleMapsUrl: "https://maps.app.goo.gl/qMZW5WFhLt9u1n2G8",
    resumoDireitosPlano: {
      planoCodigo: "avaliacao_inicial",
      situacaoAssinatura: "ativa",
      limiteProfissionaisAtivos: 4,
      limiteEnviosEmailMensal: 50,
      permitePublicacaoPublica: true,
    },
  };
}

export function criarIdentificadorPublicoOdontoCaboFrio(agoraIso: string) {
  return {
    organizacaoId: ID_ORG_ODONTO_CABO_FRIO,
    situacao: "ativo",
    criadoEmIso: agoraIso,
  };
}

export function criarServicosPrincipaisOdontoCaboFrio(agoraIso: string): ServicoOdontoDemo[] {
  return [
    {
      id: "srv-odonto-cf-1",
      organizacaoId: ID_ORG_ODONTO_CABO_FRIO,
      nome: "Implante Dentário",
      resumo:
        "Reposição fixa e segura de dentes perdidos com planejamento digital e materiais de alta durabilidade.",
      categoria: "Implantodontia",
      rotuloPrecoOpcional: "Sob avaliação",
      prazoOuDuracao: "60 min",
      ordemExibicao: 1,
      ativo: true,
      atualizadoEmIso: agoraIso,
    },
    {
      id: "srv-odonto-cf-2",
      organizacaoId: ID_ORG_ODONTO_CABO_FRIO,
      nome: "Raio-X Odontológico",
      resumo:
        "Exame radiográfico rápido e preciso para diagnóstico detalhado de raízes, ossos e cáries ocultas.",
      categoria: "Diagnóstico",
      rotuloPrecoOpcional: "Sob consulta",
      prazoOuDuracao: "20 min",
      ordemExibicao: 2,
      ativo: true,
      atualizadoEmIso: agoraIso,
    },
    {
      id: "srv-odonto-cf-3",
      organizacaoId: ID_ORG_ODONTO_CABO_FRIO,
      nome: "Avaliação Odontológica",
      resumo:
        "Consulta completa com exame clínico e plano de tratamento personalizado para a sua saúde bucal.",
      categoria: "Clínica Geral",
      rotuloPrecoOpcional: "Agende sua avaliação",
      prazoOuDuracao: "30 min",
      ordemExibicao: 3,
      ativo: true,
      atualizadoEmIso: agoraIso,
    },
    {
      id: "srv-odonto-cf-4",
      organizacaoId: ID_ORG_ODONTO_CABO_FRIO,
      nome: "Limpeza Dental (Profilaxia)",
      resumo:
        "Remoção de tártaro, placa bacteriana e polimento dental para prevenir gengivite e manter o hálito fresco.",
      categoria: "Prevenção",
      rotuloPrecoOpcional: "Sob consulta",
      prazoOuDuracao: "40 min",
      ordemExibicao: 4,
      ativo: true,
      atualizadoEmIso: agoraIso,
    },
    {
      id: "srv-odonto-cf-5",
      organizacaoId: ID_ORG_ODONTO_CABO_FRIO,
      nome: "Clareamento Dental",
      resumo:
        "Tratamento estético seguro para recuperar o branco natural do sorriso com acompanhamento profissional.",
      categoria: "Estética Dental",
      rotuloPrecoOpcional: "Sob avaliação",
      prazoOuDuracao: "50 min",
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
    const diaSemana = data.getDay(); // 0 = Dom, 6 = Sáb

    if (diaSemana === 0) continue;

    const iso = data.toISOString().slice(0, 10);
    if (diaSemana === 6) {
      datasAbertas[iso] = [{ inicio: "08:00", fim: "12:00" }];
    } else {
      datasAbertas[iso] = [
        { inicio: "08:00", fim: "12:00" },
        { inicio: "13:00", fim: "18:00" },
      ];
    }
  }

  return datasAbertas;
}

export function criarConfiguracaoAgendaOdontoCaboFrio(
  agoraIso: string,
): ConfiguracaoAgendaOrganizacao {
  return {
    organizacaoId: ID_ORG_ODONTO_CABO_FRIO,
    ativo: true,
    fusoHorario: "America/Sao_Paulo",
    duracaoSlotMinutos: 30,
    intervaloEntreSlotsMinutos: 0,
    antecedenciaMinimaHoras: 2,
    janelaMaximaDias: 60,
    datasAbertas: gerarDatasAbertasProximosDias(30),
    horarioPadraoAplicacaoRapida: [
      { inicio: "08:00", fim: "12:00" },
      { inicio: "13:00", fim: "18:00" },
    ],
    atualizadoEmIso: agoraIso,
  };
}

export function criarConfiguracaoPaginaOdontoCaboFrio(agoraIso: string) {
  return {
    organizacaoId: ID_ORG_ODONTO_CABO_FRIO,
    paletaId: "titanio_onix",
    tipografiaId: "contemporaneo_minimalista",
    identidade: {
      nomeExibicao: "OdontoCompany Cabo Frio",
      mostrarNomeExibicao: true,
      subtituloCurto: "Clínica Odontológica · Jardim Esperança",
      mostrarSubtituloCurto: true,
      cidadeEstado: "Cabo Frio · RJ · Jardim Esperança",
      urlMapaEnderecoOpcional: "https://maps.app.goo.gl/qMZW5WFhLt9u1n2G8",
      celularOpcional: "(22) 99900-0486",
      horarioFuncionamentoOpcional: "Seg a Sex 08h - 18h | Sáb 08h às 12h",
    },
    chamadaEditorial: {
      sobretituloOpcional: "OdontoCompany Cabo Frio",
      tituloPrincipal: "Cuidando do seu sorriso com tecnologia e atendimento humanizado.",
      descricaoCurta:
        "Implante dentário, raio-x, avaliação, limpeza e clareamento com horários disponíveis.",
      rotuloCta: "Agendar horário",
      fluxoId: "exp-agenda-odonto-cf",
    },
    acoesPrincipais: [],
    chamadasEditoriaisAdicionais: [],
    obrasDestaqueGaleria: [],
    redesSociais: {},
    seo: {
      tituloPagina: "OdontoCompany Cabo Frio | Clínica Odontológica",
      descricaoMeta:
        "Agende sua avaliação, implante dentário, raio-x, limpeza ou clareamento na OdontoCompany Cabo Frio.",
    },
    atualizadoEmIso: agoraIso,
  };
}

export function criarPaginaPublicadaOdontoCaboFrio(agoraIso: string) {
  return {
    ...criarConfiguracaoPaginaOdontoCaboFrio(agoraIso),
    identificadorPublico: SLUG_ODONTO_CABO_FRIO,
    publicado: true,
    paginaAtiva: true,
    versaoPublicada: 1,
  };
}

export function criarExperienciaAgendaOdontoCaboFrio(agoraIso: string) {
  return {
    id: "exp-agenda-odonto-cf",
    organizacaoId: ID_ORG_ODONTO_CABO_FRIO,
    tipoAcao: "agenda",
    titulo: "Agendar Consulta",
    descricao: "Escolha o melhor dia e horário disponível para o seu atendimento.",
    rotuloBotaoOpcional: "Agendar horário",
    etapas: [],
    ordemExibicao: 1,
    ativo: true,
    atualizadoEmIso: agoraIso,
  };
}
