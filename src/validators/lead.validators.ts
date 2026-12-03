import { z } from "zod";

export const estadoLeadSchema = z.enum([
  "NOVO",
  "PENDENTE",
  "SEM_RESPOSTA",
  "RECUSADO",
  "INSCRITO"
]);

export const criarLeadSchema = z
  .object({
    email: z.string().trim().email("Email invalido").max(254),
    indicadoPorId: z.coerce.number().int().positive()
  })
  .strict();

export const atualizarLeadSchema = z
  .object({
    estado: estadoLeadSchema
  })
  .strict();

export const idLeadSchema = z.object({
  id: z.coerce.number().int().positive()
});

export const listarLeadsQuerySchema = z
  .object({
    page: z.coerce.number().int().positive().max(1_000_000).default(1),
    pageSize: z.coerce.number().int().positive().max(100).default(20),
    estado: estadoLeadSchema.optional(),
    indicadoPorId: z.coerce.number().int().positive().optional()
  })
  .strict();

export const registarTentativaSchema = z.object({}).strict();
