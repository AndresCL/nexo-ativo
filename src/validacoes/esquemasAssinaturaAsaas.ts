import { z } from "zod";
import type { DadosCadastroFiscalAssinante } from "../dominio/assinaturas/tiposAssinaturaAsaas";

const apenasDigitos = (val: string) => val.replace(/\D/g, "");

export const esquemaDadosCadastroFiscalAssinante: z.ZodType<DadosCadastroFiscalAssinante> =
  z.object({
    nomeOuRazaoSocial: z
      .string()
      .trim()
      .min(3, "Informe a razão social ou nome completo.")
      .max(140),
    cpfOuCnpj: z
      .string()
      .trim()
      .transform(apenasDigitos)
      .refine((val) => val.length === 11 || val.length === 14, {
        message: "CPF deve ter 11 dígitos ou CNPJ deve ter 14 dígitos.",
      }),
    email: z.string().trim().toLowerCase().email("Informe um e-mail válido para cobrança."),
    telefone: z
      .string()
      .trim()
      .transform(apenasDigitos)
      .refine((val) => val.length === 0 || (val.length >= 10 && val.length <= 11), {
        message: "Telefone deve conter DDD e ter 10 ou 11 dígitos.",
      })
      .optional(),
    cep: z
      .string()
      .trim()
      .transform(apenasDigitos)
      .refine((val) => val.length === 0 || val.length === 8, {
        message: "CEP deve conter exatamente 8 dígitos.",
      })
      .optional(),
    enderecoNumero: z.string().trim().max(20).optional(),
  });

export const esquemaSolicitacaoCriarAssinatura = z.object({
  organizacaoId: z.string().min(2),
  planoCodigo: z.enum(["pro", "equipe"]),
  cicloCobranca: z.enum(["semestral", "anual"]).default("anual"),
  modalidadePagamento: z.enum(["a_vista", "parcelado"]).default("parcelado"),
  quantidadeParcelas: z.number().int().min(1).max(12).optional(),
  contratarImplantacaoAssistida: z.boolean(),
  dadosFiscais: esquemaDadosCadastroFiscalAssinante,
});

export type DadosSolicitacaoCriarAssinatura = z.infer<typeof esquemaSolicitacaoCriarAssinatura>;

export const esquemaPayloadWebhookAsaas = z.object({
  id: z.string().nullish(),
  event: z.string(),
  payment: z
    .object({
      id: z.string(),
      customer: z.string(),
      subscription: z.string().nullish(),
      installment: z.string().nullish(),
      installmentNumber: z.number().nullish(),
      value: z.number(),
      netValue: z.number().nullish(),
      status: z.string(),
      billingType: z.string(),
      dueDate: z.string(),
      paymentDate: z.string().nullish(),
      invoiceUrl: z.string().nullish(),
      bankSlipUrl: z.string().nullish(),
      externalReference: z.string().nullish(), // organizacaoId armazenado aqui
    })
    .nullish(),
  subscription: z
    .object({
      id: z.string(),
      customer: z.string(),
      value: z.number(),
      status: z.string(),
      billingType: z.string(),
      nextDueDate: z.string().nullish(),
      externalReference: z.string().nullish(),
    })
    .nullish(),
});

export type PayloadWebhookAsaas = z.infer<typeof esquemaPayloadWebhookAsaas>;
