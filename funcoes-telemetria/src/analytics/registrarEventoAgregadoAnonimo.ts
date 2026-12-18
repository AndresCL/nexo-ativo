import { FieldValue, type Firestore } from "firebase-admin/firestore";
import type { TipoEventoTelemetriaAnonima } from "../../../src/dominio/analytics/tiposMetricasAgregadas";
import {
  normalizarChaveGeografica,
  type ResolvedorGeolocalizacaoIp,
} from "../../../src/dominio/analytics/tiposMetricasGeograficas";
import { ErroValidacaoDominio } from "../../../src/dominio/erros/errosDominio";
import { esquemaRegistroEventoAnonimo } from "../../../src/validacoes/esquemasTelemetriaAnonima";

const CAMPO_POR_EVENTO: Readonly<Record<TipoEventoTelemetriaAnonima, string | null>> = {
  visualizacao_vitrine: "visualizacoesVitrine",
  visualizacao_cartao: "visualizacoesCartao",
  clique_acao_home: "cliquesAcoesHome",
  abertura_microfluxo: "aberturasMicrofluxo",
  avanco_etapa_microfluxo: null,
  conclusao_microfluxo: "conclusoesMicrofluxo",
  clique_whatsapp: "cliquesWhatsapp",
  clique_ligacao: "cliquesLigacao",
};

export interface OpcoesGeoIpTelemetria {
  readonly ipCliente?: string | null;
  readonly resolvedorGeoIp?: ResolvedorGeolocalizacaoIp;
  readonly temMmdb?: boolean;
}

/**
 * Registra o incremento atômico de uma métrica diária agregada sem reter
 * nenhum endereço IP, cookie de rastreamento ou informação de visitante.
 * Quando aplicável, resolve país/cidade em memória e descarta o IP imediatamente.
 */
export async function executarRegistroEventoAgregadoAnonimo(
  bancoDados: Firestore,
  entradaBruta: unknown,
  opcoesGeoIp?: OpcoesGeoIpTelemetria,
): Promise<{ registrado: boolean; dataIso: string }> {
  const validacao = esquemaRegistroEventoAnonimo.safeParse(entradaBruta);
  if (!validacao.success) {
    throw new ErroValidacaoDominio("Dados de telemetria inválidos.", "TELEMETRIA_INVALIDA");
  }

  const {
    organizacaoId,
    tipoEvento,
    canalOrigem,
    pontoEntrada,
    qrCodeOrigem,
    cartaoProfissionalId,
    cartaoProfissionalNome,
    acaoHomeId,
    acaoHomeRotulo,
    microfluxoId,
    microfluxoTitulo,
    profissionalId,
    profissionalNome,
    primeiraVisualizacaoSessao,
    primeiroCliqueSessao,
  } = validacao.data;
  const hojeDataIso = new Date().toISOString().split("T")[0]!;
  const agoraIso = new Date().toISOString();

  const refOrganizacao = bancoDados.collection("organizacoes").doc(organizacaoId);
  const refMetrica = refOrganizacao.collection("metricasDiarias").doc(hojeDataIso);

  const ehVisualizacao =
    tipoEvento === "visualizacao_vitrine" || tipoEvento === "visualizacao_cartao";
  const ehCliqueAcao =
    tipoEvento === "clique_acao_home" ||
    tipoEvento === "abertura_microfluxo" ||
    tipoEvento === "clique_whatsapp" ||
    tipoEvento === "clique_ligacao";

  const campoIncrementar = CAMPO_POR_EVENTO[tipoEvento];
  const payloadAtualizacao: Record<string, unknown> = {
    dataIso: hojeDataIso,
    ...(campoIncrementar ? { [campoIncrementar]: FieldValue.increment(1) } : {}),
    ...(primeiraVisualizacaoSessao && ehVisualizacao
      ? { sessoesUnicas: FieldValue.increment(1) }
      : {}),
    ...(primeiroCliqueSessao && ehCliqueAcao
      ? { sessoesComCliqueAcao: FieldValue.increment(1) }
      : {}),
    atualizadoEmIso: agoraIso,
  };

  // Atribuição de Canal de Origem
  if (canalOrigem) {
    const dadosCanal: Record<string, unknown> = {};
    if (tipoEvento === "visualizacao_vitrine" || tipoEvento === "visualizacao_cartao") {
      dadosCanal.visualizacoes = FieldValue.increment(1);
    } else if (tipoEvento === "clique_acao_home") {
      dadosCanal.cliquesAcoesHome = FieldValue.increment(1);
    } else if (tipoEvento === "abertura_microfluxo") {
      dadosCanal.aberturasFluxo = FieldValue.increment(1);
    } else if (tipoEvento === "clique_whatsapp") {
      dadosCanal.contatosWhatsapp = FieldValue.increment(1);
    }
    payloadAtualizacao.porCanal = {
      [canalOrigem]: dadosCanal,
    };
  }

  // Atribuição granular por QR Code (vitrine, profissional_<slug>, fluxo_<id>)
  if (qrCodeOrigem) {
    const seguroQr = qrCodeOrigem.replace(/[./#$\[\]]/g, "_");
    const dadosQr: Record<string, unknown> = {};
    if (tipoEvento === "visualizacao_vitrine" || tipoEvento === "visualizacao_cartao") {
      dadosQr.visualizacoes = FieldValue.increment(1);
    } else if (tipoEvento === "abertura_microfluxo") {
      dadosQr.aberturasFluxo = FieldValue.increment(1);
    } else if (tipoEvento === "conclusao_microfluxo") {
      dadosQr.conclusoesFluxo = FieldValue.increment(1);
    } else if (tipoEvento === "clique_whatsapp") {
      dadosQr.contatosWhatsapp = FieldValue.increment(1);
    }
    if (Object.keys(dadosQr).length > 0) {
      payloadAtualizacao.porQrCode = {
        [seguroQr]: dadosQr,
      };
    }
  }

  // Atribuição de Cartão VIP de Colaborador
  if (cartaoProfissionalId) {
    const seguroCartaoId = cartaoProfissionalId.replace(/[./#$\[\]]/g, "_");
    const dadosCartao: Record<string, unknown> = {};
    if (cartaoProfissionalNome) {
      dadosCartao.nome = cartaoProfissionalNome;
    }
    if (tipoEvento === "visualizacao_cartao") {
      dadosCartao.visualizacoes = FieldValue.increment(1);
    } else if (tipoEvento === "clique_acao_home") {
      dadosCartao.cliquesAcoesHome = FieldValue.increment(1);
    } else if (tipoEvento === "abertura_microfluxo") {
      dadosCartao.fluxosIniciados = FieldValue.increment(1);
    } else if (tipoEvento === "clique_whatsapp") {
      dadosCartao.contatosWhatsapp = FieldValue.increment(1);
    }
    if (Object.keys(dadosCartao).length > 0) {
      payloadAtualizacao.porCartao = {
        [seguroCartaoId]: dadosCartao,
      };
    }
  }

  // Cliques em Botões Específicos da Home
  if (acaoHomeId) {
    const seguroAcao = acaoHomeId.replace(/[./#$\[\]]/g, "_");
    const dadosAcao: Record<string, unknown> = {
      cliques: FieldValue.increment(1),
    };
    if (acaoHomeRotulo) {
      dadosAcao.rotulo = acaoHomeRotulo;
    }
    payloadAtualizacao.porAcaoHome = {
      [seguroAcao]: dadosAcao,
    };
  }

  // Métricas por Microfluxo individual
  if (microfluxoId) {
    const seguroId = microfluxoId.replace(/[./#$\[\]]/g, "_");
    const dadosMicro: Record<string, unknown> = {};
    if (tipoEvento === "abertura_microfluxo") {
      dadosMicro.aberturas = FieldValue.increment(1);
      const ehAberturaPermalink =
        pontoEntrada !== undefined
          ? pontoEntrada === "experiencia"
          : canalOrigem === "permalink";
      if (ehAberturaPermalink) {
        dadosMicro.aberturasPermalink = FieldValue.increment(1);
      }
    } else if (tipoEvento === "conclusao_microfluxo") {
      dadosMicro.conclusoes = FieldValue.increment(1);
    } else if (tipoEvento === "avanco_etapa_microfluxo" && validacao.data.etapaId) {
      const seguroEtapaId = validacao.data.etapaId.replace(/[./#$\[\]]/g, "_");
      dadosMicro.porEtapa = {
        [seguroEtapaId]: FieldValue.increment(1),
      };
    }
    if (microfluxoTitulo) {
      dadosMicro.titulo = microfluxoTitulo;
    }
    payloadAtualizacao.porMicrofluxo = {
      [seguroId]: dadosMicro,
    };
  }

  // Métricas por Profissional selecionado
  if (profissionalId) {
    const seguroId = profissionalId.replace(/[./#$\[\]]/g, "_");
    const dadosProf: Record<string, unknown> = {};
    if (tipoEvento === "clique_whatsapp" || tipoEvento === "clique_ligacao") {
      dadosProf.contatos = FieldValue.increment(1);
    } else if (tipoEvento === "conclusao_microfluxo") {
      dadosProf.solicitacoes = FieldValue.increment(1);
    }
    if (profissionalNome) {
      dadosProf.nome = profissionalNome;
    }
    if (Object.keys(dadosProf).length > 0) {
      payloadAtualizacao.porProfissional = {
        [seguroId]: dadosProf,
      };
    }
  }

  await refMetrica.set(payloadAtualizacao, { merge: true });

  // Origem geográfica agregada: apenas na 1ª visualização da sessão (fail-open)
  if (ehVisualizacao && primeiraVisualizacaoSessao === true) {
    let paisResolvido: string | null = null;
    try {
      const localizacao =
        opcoesGeoIp?.ipCliente && opcoesGeoIp.resolvedorGeoIp
          ? await opcoesGeoIp.resolvedorGeoIp.resolverPorIp(opcoesGeoIp.ipCliente)
          : null;

      if (localizacao) {
        paisResolvido = localizacao.paisCodigo;
        const chavePais = normalizarChaveGeografica(localizacao.paisCodigo);
        const refGeo = refOrganizacao
          .collection("metricasGeograficasDiarias")
          .doc(hojeDataIso);

        const payloadGeo: Record<string, unknown> = {
          dataIso: hojeDataIso,
          totalSessoesComLocalizacao: FieldValue.increment(1),
          porPais: {
            [chavePais]: {
              codigo: localizacao.paisCodigo,
              nome: localizacao.paisNome,
              sessoesUnicas: FieldValue.increment(1),
            },
          },
          atualizadoEmIso: agoraIso,
        };

        if (localizacao.cidade) {
          const chaveCidade = normalizarChaveGeografica(
            `${localizacao.paisCodigo}_${localizacao.regiao ?? ""}_${localizacao.cidade}`,
          );
          payloadGeo.porCidade = {
            [chaveCidade]: {
              nome: localizacao.cidade,
              ...(localizacao.regiao ? { regiao: localizacao.regiao } : {}),
              paisCodigo: localizacao.paisCodigo,
              sessoesUnicas: FieldValue.increment(1),
            },
          };
        }

        await refGeo.set(payloadGeo, { merge: true });
      }
    } catch {
      // Fail-open: falha geográfica nunca deve interromper o registro da telemetria
    }

    console.info("[telemetria] geo", {
      organizacaoId,
      temIp: Boolean(opcoesGeoIp?.ipCliente),
      temMmdb: opcoesGeoIp?.temMmdb ?? null,
      paisResolvido,
    });
  }

  return {
    registrado: true,
    dataIso: hojeDataIso,
  };
}

