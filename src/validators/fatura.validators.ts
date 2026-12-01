import { z } from "zod";

export const criarFaturaSchema = z
  .object({
    clienteId: z.coerce.number().int().positive(),
    vendusDocumentoId: z.string().trim().min(1).max(100).nullable().optional(),
    descontoPercentagem: z
      .number()
      .min(0, "Desconto minimo: 0")
      .max(100, "Desconto maximo: 100"),
    emitidaEm: z.string().datetime({ offset: true }).optional()
  })
  .strict();

export const atualizarFaturaSchema = z
  .object({
    descontoPercentagem: z
      .number()
      .min(0, "Desconto minimo: 0")
      .max(100, "Desconto maximo: 100")
  })
  .strict();

export const idFaturaSchema = z.object({
  id: z.coerce.number().int().positive()
});
