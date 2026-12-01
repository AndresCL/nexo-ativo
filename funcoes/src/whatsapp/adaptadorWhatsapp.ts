import { parametrosAvisoSolicitacao } from "../../../src/dominio/notificacoes/tiposNotificacoes";
import { ehTokenSolicitacaoValido } from "../../../src/dominio/notificacoes/linksSolicitacao";

export class ErroEnvioWhatsapp extends Error {
  constructor(
    readonly codigo: string,
    readonly podeTentarNovamente = false,
    readonly resultadoIncerto = false,
  ) {
    super(codigo);
  }
}
export interface AvisoSolicitacaoWhatsapp {
  readonly tipo?: "solicitacao";
  readonly empresa: string;
  readonly formulario: string;
  readonly token: string;
  readonly destinatario: string;
}
export interface AvisoAgendamentoWhatsapp {
  readonly tipo: "agendamento";
  readonly empresa: string;
  readonly dataIso: string;
  readonly horarioInicio: string;
  readonly token: string;
  readonly destinatario: string;
}
export interface PortaEnvioWhatsapp {
  enviar(aviso: AvisoSolicitacaoWhatsapp | AvisoAgendamentoWhatsapp): Promise<string>;
}

export class AdaptadorWhatsappCloudApi implements PortaEnvioWhatsapp {
  constructor(
    private readonly config: {
      token: string;
      remetenteId: string;
      versao: string;
      templateId: string;
      templateAgendamentoId?: string;
      fetch?: typeof fetch;
    },
  ) {}

  async enviar(aviso: AvisoSolicitacaoWhatsapp | AvisoAgendamentoWhatsapp): Promise<string> {
    if (
      !this.config.token ||
      !/^\d+$/.test(this.config.remetenteId) ||
      !/^v\d+\.\d+$/.test(this.config.versao)
    ) {
      throw new ErroEnvioWhatsapp("CONFIGURACAO_PLATAFORMA_PENDENTE", true);
    }
    if (!ehTokenSolicitacaoValido(aviso.token) || !/^\+[1-9]\d{7,14}$/.test(aviso.destinatario)) {
      throw new ErroEnvioWhatsapp("DESTINO_INVALIDO");
    }
    const agenda = aviso.tipo === "agendamento";
    const templateId = agenda ? this.config.templateAgendamentoId : this.config.templateId;
    if (!templateId || !/^\d+$/.test(templateId))
      throw new ErroEnvioWhatsapp("TEMPLATE_NAO_CONFIGURADO");
    if (
      agenda &&
      (!/^\d{4}-\d{2}-\d{2}$/.test(aviso.dataIso) || !/^\d{2}:\d{2}$/.test(aviso.horarioInicio))
    )
      throw new ErroEnvioWhatsapp("DADOS_AGENDAMENTO_INVALIDOS");
    const requisitar = this.config.fetch ?? fetch;
    const base = `https://graph.facebook.com/${this.config.versao}`;
    const headers = {
      Authorization: `Bearer ${this.config.token}`,
      "Content-Type": "application/json",
    };
    // Uma reclassificação não pode gerar silenciosamente envios de marketing.
    let revisao: Response;
    try {
      revisao = await requisitar(`${base}/${templateId}?fields=status,category,name,language`, {
        headers,
        signal: AbortSignal.timeout(15_000),
      });
    } catch {
      throw new ErroEnvioWhatsapp("REVISAO_TEMPLATE_INDISPONIVEL", true);
    }
    if (!revisao.ok) throw new ErroEnvioWhatsapp("REVISAO_TEMPLATE_INDISPONIVEL", true);
    const template = (await revisao.json()) as {
      status?: string;
      category?: string;
      name?: string;
      language?: string;
    };
    if (template.status !== "APPROVED" || template.category !== "UTILITY") {
      throw new ErroEnvioWhatsapp("TEMPLATE_NAO_APROVADO_COMO_UTILITY", true);
    }
    if (agenda && (template.name !== "nexo_novo_agendamento" || template.language !== "pt_BR"))
      throw new ErroEnvioWhatsapp("TEMPLATE_AGENDAMENTO_INCORRETO");
    const parametros = parametrosAvisoSolicitacao(
      aviso.empresa,
      agenda ? "" : aviso.formulario,
      aviso.token,
    );
    const corpo = agenda
      ? [
          {
            type: "text",
            parameter_name: "data",
            text: aviso.dataIso.split("-").reverse().join("/"),
          },
          { type: "text", parameter_name: "horario", text: aviso.horarioInicio },
        ]
      : [
          { type: "text", parameter_name: "formulario", text: parametros.formulario },
          { type: "text", parameter_name: "protocolo", text: parametros.protocolo },
        ];
    let resposta: Response;
    try {
      resposta = await requisitar(`${base}/${this.config.remetenteId}/messages`, {
        method: "POST",
        headers,
        signal: AbortSignal.timeout(20_000),
        body: JSON.stringify({
          messaging_product: "whatsapp",
          recipient_type: "individual",
          to: aviso.destinatario.slice(1),
          type: "template",
          template: {
            name: agenda ? "nexo_novo_agendamento" : "nexo_nova_solicitacao",
            language: { code: "pt_BR" },
            components: [
              {
                type: "header",
                parameters: [{ type: "text", parameter_name: "empresa", text: parametros.empresa }],
              },
              {
                type: "body",
                parameters: corpo,
              },
              {
                type: "button",
                sub_type: "url",
                index: "0",
                parameters: [{ type: "text", text: aviso.token }],
              },
            ],
          },
        }),
      });
    } catch {
      // A Meta não fornece chave de idempotência para /messages. Não repetir um POST cujo resultado desconhecemos.
      throw new ErroEnvioWhatsapp("RESULTADO_ENVIO_DESCONHECIDO", false, true);
    }
    if (!resposta.ok) {
      if (resposta.status >= 500)
        throw new ErroEnvioWhatsapp("RESULTADO_ENVIO_DESCONHECIDO", false, true);
      throw new ErroEnvioWhatsapp(`META_HTTP_${resposta.status}`, resposta.status === 429);
    }
    try {
      const dados = (await resposta.json()) as { messages?: Array<{ id?: string }> };
      if (dados.messages?.[0]?.id) return dados.messages[0].id;
    } catch {
      /* POST pode ter sido aceito: resultado ambíguo. */
    }
    throw new ErroEnvioWhatsapp("RESULTADO_ENVIO_DESCONHECIDO", false, true);
  }
}
