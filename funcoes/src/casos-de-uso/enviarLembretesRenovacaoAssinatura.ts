import type { Firestore } from "firebase-admin/firestore";
import {
  calcularDiasRestantesVigencia,
  DIAS_CARENCIA_APOS_VIGENCIA,
  type RegistroAssinaturaAsaas,
} from "../../../src/dominio/assinaturas/tiposAssinaturaAsaas";
import type { Organizacao } from "../../../src/dominio/entidades/autenticacaoEOrganizacao";
import {
  AdaptadorResendEmailHttp,
  type PortaProvedorEmailTransacional,
} from "../email/adaptadorResendEmail";

export type MarcoLembreteRenovacao = "15d" | "3d" | "0d";

export interface ResultadoLembretesRenovacao {
  readonly analisadas: number;
  readonly enviados: number;
}

export function determinarMarcoLembreteRenovacao(
  diasRestantes: number,
): MarcoLembreteRenovacao | null {
  if (diasRestantes <= 0) return "0d";
  if (diasRestantes <= 3) return "3d";
  if (diasRestantes <= 15) return "15d";
  return null;
}

function formatarDataBr(dataIso: string): string {
  const [ano, mes, dia] = dataIso.slice(0, 10).split("-");
  if (!ano || !mes || !dia) return dataIso;
  return `${dia}/${mes}/${ano}`;
}

/**
 * Envia lembretes de renovação (15d, 3d e 0d antes do fim da vigência) apenas para
 * contratos semestrais/anuais sem renovação automática. Nunca gera cobrança sozinho.
 */
export async function executarLembretesRenovacaoAssinatura(
  bancoDados: Firestore,
  provedorEmail: PortaProvedorEmailTransacional = new AdaptadorResendEmailHttp(),
  agora: Date = new Date(),
  urlBasePainel: string = process.env.URL_PUBLICA_PLATAFORMA?.trim() || "https://nexoativo.com.br",
): Promise<ResultadoLembretesRenovacao> {
  const snapAssinaturas = await bancoDados
    .collection("assinaturas")
    .where("situacaoInterna", "in", ["ativa", "em_carencia"])
    .get();

  let analisadas = 0;
  let enviados = 0;
  const remetente =
    process.env.EMAIL_REMETENTE_PADRAO?.trim() || "Nexo Ativo <no-reply@nexoativo.com.br>";
  const agoraIso = agora.toISOString();

  for (const docAssinatura of snapAssinaturas.docs) {
    const assinatura = docAssinatura.data() as Partial<RegistroAssinaturaAsaas>;

    // Assinaturas mensais legadas renovam automaticamente no Asaas
    if (assinatura.assinaturaAsaasId && (!assinatura.cicloCobranca || assinatura.cicloCobranca === "mensal")) {
      continue;
    }

    if (!assinatura.vigenciaAteIso) {
      continue;
    }

    analisadas += 1;
    const diasRestantes = calcularDiasRestantesVigencia(assinatura.vigenciaAteIso, agora);
    if (diasRestantes === null || diasRestantes > 15 || diasRestantes < -DIAS_CARENCIA_APOS_VIGENCIA) {
      continue;
    }

    const marco = determinarMarcoLembreteRenovacao(diasRestantes);
    if (!marco) {
      continue;
    }

    const chaveVigenciaMarco = `${assinatura.vigenciaAteIso.slice(0, 10)}_${marco}`;
    if (assinatura.lembretesRenovacaoEnviados?.[chaveVigenciaMarco]) {
      continue;
    }

    const organizacaoId = assinatura.organizacaoId || docAssinatura.id;
    const [docOrg, docConfigEmail] = await Promise.all([
      bancoDados.collection("organizacoes").doc(organizacaoId).get(),
      bancoDados
        .collection("organizacoes")
        .doc(organizacaoId)
        .collection("configuracoes")
        .doc("email")
        .get(),
    ]);
    if (!docOrg.exists) {
      continue;
    }

    const organizacao = docOrg.data() as Organizacao;
    const emailsConfig = docConfigEmail.exists
      ? ((docConfigEmail.data()?.emailsDestinatariosEquipe as string[] | undefined) ?? [])
      : [];
    const emailDestino = emailsConfig[0]?.trim();
    if (!emailDestino) {
      continue;
    }

    const dataFormatada = formatarDataBr(assinatura.vigenciaAteIso);
    const linkPainel = `${urlBasePainel.replace(/\/+$/, "")}/painel/assinatura`;
    const assunto =
      marco === "0d"
        ? `Sua vigência encerrou em ${dataFormatada} — renove seu Plano Pro`
        : marco === "3d"
          ? `Faltam poucos dias: seu Plano Pro vence em ${dataFormatada}`
          : `Lembrete: seu Plano Pro vence em ${dataFormatada}`;

    const textoCorpo =
      marco === "0d"
        ? `Olá! A vigência do seu Plano Pro (${organizacao.nome}) venceu em ${dataFormatada}. Sua vitrine segue no ar durante ${DIAS_CARENCIA_APOS_VIGENCIA} dias de carência para você renovar sem interrupção em: ${linkPainel}`
        : `Olá! A vigência do seu Plano Pro (${organizacao.nome}) encerra em ${dataFormatada}. Como o plano não possui renovação automática, você pode renovar antecipadamente (sem perder nenhum dia) em: ${linkPainel}`;

    const htmlCorpo = `<p>${textoCorpo.replace(linkPainel, `<a href="${linkPainel}">Acessar painel de assinatura</a>`)}</p>`;

    await provedorEmail.enviarEmailIdempotente({
      de: remetente,
      para: [emailDestino],
      assunto,
      textoPuro: textoCorpo,
      html: htmlCorpo,
      chaveIdempotencia: `lembrete-renovacao-${organizacaoId}-${chaveVigenciaMarco}`,
    });

    await docAssinatura.ref.set(
      {
        lembretesRenovacaoEnviados: {
          ...(assinatura.lembretesRenovacaoEnviados ?? {}),
          [chaveVigenciaMarco]: agoraIso,
        },
        atualizadoEmIso: agoraIso,
      },
      { merge: true },
    );

    enviados += 1;
  }

  return { analisadas, enviados };
}
