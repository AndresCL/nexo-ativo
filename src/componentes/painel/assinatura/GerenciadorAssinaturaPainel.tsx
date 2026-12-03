"use client";

import { GavetaAjudaPainel } from "@/componentes/ajuda/GavetaAjudaPainel";

import { useRouter } from "next/navigation";
import { useRef, useState } from "react";
import { Botao } from "@/componentes/interface/Botao";
import {
  calcularDiasRestantesVigencia,
  CATALOGO_PLANOS_FLUXO,
  DIAS_CARENCIA_APOS_VIGENCIA,
  podeRenovarContratoAtual,
  type CobrancaHistoricoAsaas,
  type RegistroAssinaturaAsaas,
} from "@/dominio/assinaturas/tiposAssinaturaAsaas";
import type {
  Organizacao,
} from "@/dominio/entidades/autenticacaoEOrganizacao";
import {
  determinarEstadoCicloAssinatura,
} from "@/dominio/assinaturas/mapeadorCicloAssinatura";
import { ValorMonetarioCentavos } from "@/dominio/objetos-valor/valorMonetarioCentavos";
import {
  servicoAssinaturasPainelCliente,
  type PortaAssinaturasPainelCliente,
} from "@/infraestrutura/painel/servicoAssinaturasPainelCliente";
import { notificar } from "@/componentes/interface/notificacoes/notificar";
import { useRevalidarAoFocarAba } from "@/ganchos/useRevalidarAoFocarAba";
import { combinarClasses } from "@/utilitarios/combinarClasses";

import { BannerCicloAssinatura } from "./BannerCicloAssinatura";
import { SecaoMetricasAssinatura } from "./SecaoMetricasAssinatura";
import { SecaoPlanosDisponiveis } from "./SecaoPlanosDisponiveis";
import { TabelaHistoricoCobrancas } from "./TabelaHistoricoCobrancas";
import { SecaoCancelamentoAssinatura } from "./SecaoCancelamentoAssinatura";
import {
  DialogoContratacaoAssinatura,
  type DadosSubmissaoContratacao,
} from "./DialogoContratacaoAssinatura";

export interface PropriedadesGerenciadorAssinaturaPainel {
  readonly organizacao: Organizacao;
  readonly assinaturaAtual: RegistroAssinaturaAsaas | null;
  readonly cobrancas: readonly CobrancaHistoricoAsaas[];
  readonly podeGerenciarAssinatura: boolean;
  readonly emailUsuario?: string | null;
  readonly servicoAssinaturas?: PortaAssinaturasPainelCliente;
}

function formatarData(dataIso: string): string {
  return dataIso.replace(/^(\d{4})-(\d{2})-(\d{2}).*$/, "$3/$2/$1");
}

export function GerenciadorAssinaturaPainel({
  organizacao,
  assinaturaAtual,
  cobrancas,
  podeGerenciarAssinatura,
  emailUsuario,
  servicoAssinaturas = servicoAssinaturasPainelCliente,
}: PropriedadesGerenciadorAssinaturaPainel) {
  const router = useRouter();
  useRevalidarAoFocarAba();
  const planoAtivoCodigo = organizacao.resumoDireitosPlano.planoCodigo;
  const situacaoAssinatura = organizacao.resumoDireitosPlano.situacaoAssinatura;

  const [modalContratacaoAberto, setModalContratacaoAberto] = useState(false);
  const [processando, setProcessando] = useState(false);
  const contratacaoEmCurso = useRef(false);

  const [urlCheckoutGerado, setUrlCheckoutGerado] = useState<string | null>(
    assinaturaAtual?.urlFaturaOuCheckout ?? null,
  );
  const [checkoutRecemCriado, setCheckoutRecemCriado] = useState(false);

  const estadoCiclo = determinarEstadoCicloAssinatura(organizacao, assinaturaAtual, {
    checkoutRecemCriado,
    urlCheckoutRecemCriado: urlCheckoutGerado,
  });

  const vigenciaAteIso =
    organizacao.resumoDireitosPlano.vigenciaAteIso ??
    assinaturaAtual?.vigenciaAteIso;

  const temVigenciaRestante = Boolean(
    situacaoAssinatura === "cancelada" &&
      vigenciaAteIso &&
      new Date(vigenciaAteIso).getTime() >= new Date().setHours(0, 0, 0, 0),
  );

  const temFaturaPendente =
    estadoCiclo.tipo === "aguardando_primeiro_pagamento" ||
    estadoCiclo.tipo === "reativacao_pendente";

  const estaSemPlanoAtivo =
    situacaoAssinatura !== "ativa" &&
    !temVigenciaRestante &&
    !temFaturaPendente &&
    (planoAtivoCodigo === "avaliacao_inicial" || !assinaturaAtual);

  const estaEncerradaSemAcesso = estadoCiclo.tipo === "encerrada_sem_acesso";
  const semCobrancaAtiva = estaSemPlanoAtivo || estaEncerradaSemAcesso;

  const planoAtual = CATALOGO_PLANOS_FLUXO[planoAtivoCodigo];
  const mensalidadeAtual = semCobrancaAtiva
    ? "Sem cobrança"
    : assinaturaAtual
      ? ValorMonetarioCentavos.deCentavos(
          assinaturaAtual.valorMensalCentavos,
        ).formatarMoedaBrasileira()
      : planoAtivoCodigo === "personalizado"
        ? "Sob consulta"
        : ValorMonetarioCentavos.deCentavos(
            planoAtual.mensalidadeCentavos,
          ).formatarMoedaBrasileira();

  const apoioPlanoAtual = semCobrancaAtiva
    ? "Modo Rascunho · Prévia liberada"
    : temVigenciaRestante
      ? "Cancelada · Sem renovação"
      : estadoCiclo.rotuloBadge;

  const resumoTotalContrato =
    assinaturaAtual?.valorTotalCicloCentavos &&
    assinaturaAtual.cicloCobranca &&
    assinaturaAtual.cicloCobranca !== "mensal"
      ? `${assinaturaAtual.cicloCobranca === "anual" ? "Anual" : "Semestral"} ${
          assinaturaAtual.modalidadePagamento === "parcelado" && assinaturaAtual.quantidadeParcelas
            ? `${assinaturaAtual.quantidadeParcelas}x`
            : "à vista"
        } (${ValorMonetarioCentavos.deCentavos(
          assinaturaAtual.valorTotalCicloCentavos,
        ).formatarMoedaBrasileira()})`
      : null;

  const apoioMensalidade = estaEncerradaSemAcesso
    ? "Nenhuma cobrança ativa"
    : estaSemPlanoAtivo
      ? "A partir de R$ 123,33/mês no plano anual no Pix"
      : temVigenciaRestante && vigenciaAteIso
        ? `Acesso garantido até ${formatarData(vigenciaAteIso)}`
        : assinaturaAtual?.vigenciaAteIso
          ? `${resumoTotalContrato ? `${resumoTotalContrato} · ` : ""}Vigência até ${formatarData(assinaturaAtual.vigenciaAteIso)}`
          : assinaturaAtual?.proximoVencimentoIso
            ? `Próximo vencimento: ${formatarData(assinaturaAtual.proximoVencimentoIso)}`
            : "Valor mensal equivalente do plano";

  async function submeterContratacao(dados: DadosSubmissaoContratacao) {
    if (!podeGerenciarAssinatura || contratacaoEmCurso.current) return;

    contratacaoEmCurso.current = true;
    setProcessando(true);

    try {
      const resultado = await servicoAssinaturas.criarAssinatura({
        organizacaoId: organizacao.id,
        planoCodigo: "pro",
        cicloCobranca: dados.cicloCobranca,
        modalidadePagamento: dados.modalidadePagamento,
        quantidadeParcelas: dados.quantidadeParcelas,
        contratarImplantacaoAssistida: dados.incluirImplantacao,
        dadosFiscais: {
          nomeOuRazaoSocial: dados.nomeRazaoSocial.trim(),
          cpfOuCnpj: dados.cpfOuCnpj.trim(),
          email: dados.emailCobranca.trim(),
          ...(dados.telefone.trim() ? { telefone: dados.telefone.trim() } : {}),
        },
      });

      if (resultado.urlCheckoutOuFatura) {
        setUrlCheckoutGerado(resultado.urlCheckoutOuFatura);
        setCheckoutRecemCriado(true);
      }
      setModalContratacaoAberto(false);
      notificar.sucesso("Assinatura gerada. Acesse a fatura ou o checkout para continuar.");
      router.refresh();
    } catch (erro) {
      notificar.erro(erro instanceof Error ? erro.message : "Não foi possível gerar a assinatura.");
    } finally {
      contratacaoEmCurso.current = false;
      setProcessando(false);
    }
  }

  async function aoCancelarAssinatura() {
    await servicoAssinaturas.cancelarAssinatura(organizacao.id);
    notificar.sucesso("Assinatura cancelada com sucesso.");
    router.refresh();
  }

  async function aoRestabelecerAssinatura() {
    if (!podeGerenciarAssinatura || processando) return;
    setProcessando(true);
    try {
      await servicoAssinaturas.restabelecerAssinatura(organizacao.id);
      notificar.sucesso("Renovação automática restabelecida com sucesso! Nenhuma cobrança foi gerada agora.");
      router.refresh();
    } catch (erro) {
      notificar.erro(
        erro instanceof Error
          ? erro.message
          : "Não foi possível restabelecer a renovação automática.",
      );
    } finally {
      setProcessando(false);
    }
  }

  const ehMensalLegado = Boolean(
    assinaturaAtual?.assinaturaAsaasId &&
      (!assinaturaAtual.cicloCobranca || assinaturaAtual.cicloCobranca === "mensal"),
  );
  const diasRestantesVigencia = calcularDiasRestantesVigencia(vigenciaAteIso);
  const podeRenovarAgora = Boolean(
    podeGerenciarAssinatura &&
      !ehMensalLegado &&
      podeRenovarContratoAtual(assinaturaAtual, vigenciaAteIso),
  );

  function abrirSuporteCrisp() {
    if (typeof window !== "undefined") {
      window.$crisp = window.$crisp || [];
      window.$crisp.push(["do", "chat:show"]);
      window.$crisp.push(["do", "chat:open"]);
    }
  }

  return (
    <div className="space-y-6">
      <header className="flex flex-wrap items-end justify-between gap-4 border-b border-marfim-200/80 pb-3 sm:pb-4">
        <div>
          <div className="flex items-center gap-2">
            <h1 className="text-xl font-bold tracking-tight text-mineral-950 sm:text-2xl">
              Plano & Serviços
            </h1>
            <GavetaAjudaPainel varianteGatilho="titulo" />
          </div>
          <p className="mt-1 text-xs text-mineral-600">
            Acompanhe seu plano, os recursos incluídos e suas cobranças.
          </p>
        </div>

        <div className="flex items-center gap-3">
          <span
            className={combinarClasses(
              "rounded-full border px-3 py-1 text-xs font-semibold",
              estadoCiclo.classeBadge,
            )}
          >
            {estadoCiclo.rotuloBadge}
          </span>
        </div>
      </header>

      <BannerCicloAssinatura
        estadoCiclo={estadoCiclo}
        podeGerenciar={podeGerenciarAssinatura}
        processando={processando}
        aoSolicitarReativacao={
          temVigenciaRestante ? aoRestabelecerAssinatura : () => setModalContratacaoAberto(true)
        }
      />

      {podeRenovarAgora && !temFaturaPendente ? (
        <section
          aria-label="Renovação do plano"
          className={combinarClasses(
            "flex flex-col justify-between gap-4 rounded-2xl border p-5 sm:flex-row sm:items-center",
            diasRestantesVigencia !== null && diasRestantesVigencia < 0
              ? "border-red-200 bg-red-50/70"
              : "border-amber-200 bg-amber-50/70",
          )}
        >
          <div className="space-y-1">
            <h2 className="text-sm font-semibold text-mineral-950">
              {diasRestantesVigencia !== null && diasRestantesVigencia < -DIAS_CARENCIA_APOS_VIGENCIA
                ? "Vigência do plano encerrada"
                : diasRestantesVigencia !== null && diasRestantesVigencia <= 0
                  ? `Vigência encerrada · Carência de ${DIAS_CARENCIA_APOS_VIGENCIA} dias ativa`
                  : `Seu plano vence em ${diasRestantesVigencia} dia${diasRestantesVigencia === 1 ? "" : "s"}`}
            </h2>
            <p className="text-xs text-mineral-700">
              {diasRestantesVigencia !== null && diasRestantesVigencia < -DIAS_CARENCIA_APOS_VIGENCIA
                ? "Sua vitrine pública foi pausada. Renove para reativar imediatamente."
                : "Como o plano não tem renovação automática, você pode renovar agora sem perder nenhum dia da vigência atual."}
            </p>
          </div>
          <Botao
            type="button"
            tamanho="compacto"
            disabled={processando}
            onClick={() => setModalContratacaoAberto(true)}
            className="shrink-0 rounded-lg bg-mineral-950 text-white hover:bg-mineral-800"
          >
            Renovar plano
          </Botao>
        </section>
      ) : null}

      <SecaoMetricasAssinatura
        estaSemPlanoAtivo={semCobrancaAtiva}
        ocultarCobranca={
          semCobrancaAtiva || organizacao.resumoDireitosPlano.origemAssinatura === "cortesia"
        }
        nomePlano={planoAtual.nome}
        rotuloSituacao={apoioPlanoAtual}
        mensalidadeFormatada={temVigenciaRestante ? "Sem renovação" : mensalidadeAtual}
        apoioMensalidade={apoioMensalidade}
        limiteProfissionais={
          semCobrancaAtiva
            ? CATALOGO_PLANOS_FLUXO.avaliacao_inicial.limiteProfissionaisAtivos
            : organizacao.resumoDireitosPlano.limiteProfissionaisAtivos
        }
      />

      <SecaoPlanosDisponiveis
        organizacaoNome={organizacao.nome}
        planoAtivoCodigo={planoAtivoCodigo}
        situacaoAssinatura={situacaoAssinatura}
        temVigenciaRestante={temVigenciaRestante}
        vigenciaAteIso={vigenciaAteIso}
        temFaturaPendente={temFaturaPendente}
        urlCheckoutGerado={urlCheckoutGerado}
        ehMensalLegado={ehMensalLegado}
        valorMensalContratadoCentavos={assinaturaAtual?.valorMensalCentavos}
        podeGerenciar={podeGerenciarAssinatura}
        processando={processando}
        aoAbrirModalContratacao={() => setModalContratacaoAberto(true)}
      />

      <TabelaHistoricoCobrancas
        cobrancas={cobrancas}
        situacaoAssinatura={situacaoAssinatura}
        quantidadeParcelasContrato={assinaturaAtual?.quantidadeParcelas}
        valorTotalCicloCentavos={assinaturaAtual?.valorTotalCicloCentavos}
      />

      {situacaoAssinatura === "ativa" && assinaturaAtual && podeGerenciarAssinatura ? (
        ehMensalLegado ? (
          <SecaoCancelamentoAssinatura
            vigenciaAteIso={vigenciaAteIso}
            aoConfirmarCancelamento={aoCancelarAssinatura}
          />
        ) : (
          <section
            aria-label="Informações de vigência e suporte"
            className="rounded-2xl border border-marfim-200/80 bg-white p-5 shadow-2xs sm:p-6"
          >
            <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
              <div>
                <h2 className="text-sm font-semibold text-mineral-950">
                  Plano sem renovação automática
                </h2>
                <p className="mt-1 text-xs text-mineral-500">
                  Seu acesso está garantido até{" "}
                  {vigenciaAteIso ? formatarData(vigenciaAteIso) : "o fim do período contratado"} e
                  nenhuma nova cobrança será feita automaticamente. Para reembolso dentro de 7 dias
                  (CDC) ou dúvidas, fale com o suporte.
                </p>
              </div>
              <Botao
                type="button"
                variante="operacional_secundario"
                tamanho="compacto"
                onClick={abrirSuporteCrisp}
                className="shrink-0 border-marfim-200 text-mineral-700 hover:bg-marfim-50"
              >
                Falar com suporte
              </Botao>
            </div>
          </section>
        )
      ) : null}

      <DialogoContratacaoAssinatura
        aberto={modalContratacaoAberto}
        aoMudarAberto={setModalContratacaoAberto}
        definicaoPlano={CATALOGO_PLANOS_FLUXO.pro}
        nomePadrao={organizacao.nome}
        emailPadrao={emailUsuario ?? ""}
        temFaturaPendente={temFaturaPendente}
        processando={processando}
        aoSubmeter={submeterContratacao}
      />
    </div>
  );
}
