import { z } from "zod";

const cotas = z
  .object({
    hora: z.number().int().min(0).max(100_000),
    dia: z.number().int().min(0).max(1_000_000),
    mes: z.number().int().min(0).max(10_000_000),
  })
  .strict();
export const esquemaPoliticaProtecao = z
  .object({
    cotasWhatsapp: cotas,
    submissoesPorMinuto: z.number().int().min(1).max(10_000),
    submissoesPorHora: z.number().int().min(1).max(100_000),
    origemPorMinuto: z.number().int().min(1).max(100),
    origemPorHora: z.number().int().min(1).max(1000),
  })
  .strict();
export type PoliticaProtecao = z.infer<typeof esquemaPoliticaProtecao>;

export const POLITICA_ORGANIZACAO: PoliticaProtecao = {
  cotasWhatsapp: { hora: 10, dia: 50, mes: 500 },
  submissoesPorMinuto: 30,
  submissoesPorHora: 300,
  origemPorMinuto: 5,
  origemPorHora: 30,
};
export const POLITICA_GLOBAL: PoliticaProtecao = {
  cotasWhatsapp: { hora: 100, dia: 500, mes: 5000 },
  submissoesPorMinuto: 300,
  submissoesPorHora: 3000,
  origemPorMinuto: 5,
  origemPorHora: 30,
};

export const esquemaControleProtecao = z
  .object({
    organizacaoId: z
      .string()
      .min(1)
      .max(120)
      .regex(/^[^/]+$/)
      .nullable(),
    politica: esquemaPoliticaProtecao,
    suspenso: z.boolean(),
    justificativa: z.string().trim().min(5).max(300),
  })
  .strict();
