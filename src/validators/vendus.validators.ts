import { z } from "zod";

export const idDocumentoVendusSchema = z.object({
  id: z.string().trim().refine((id) =>
    /^MOCK-[A-Za-z0-9_-]{1,64}$/.test(id) ||
    (/^[1-9]\d*$/.test(id) && Number.isSafeInteger(Number(id)))
  )
});

export const simularFaturaVendusSchema = z.union([
  z.object({}).strict().transform(() => null),
  z.object({
    simular: z.literal(true),
    clienteId: z.number().int().positive().max(2_147_483_647),
    referenciaOperacao: z.string().regex(/^[A-Za-z0-9_-]{1,64}$/),
    descontoPercentagem: z.number().min(0).max(100).multipleOf(0.01).default(0)
  }).strict()
]).prefault({});
