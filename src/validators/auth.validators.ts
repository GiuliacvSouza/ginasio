import { z } from "zod";
import { PERFIS } from "../types/utilizador.types";

const usernameSchema = z.string().trim().min(3).max(100);
const passwordSchema = z
  .string()
  .min(10)
  .max(128)
  .refine((valor) => Buffer.byteLength(valor, "utf8") <= 72, {
    message: "Palavra-passe nao pode exceder 72 bytes"
  });

export const autenticarSchema = z
  .object({
    username: usernameSchema,
    password: passwordSchema
  })
  .strict();

export const registarUtilizadorSchema = autenticarSchema.extend({ perfil: z.enum(PERFIS).optional() });

export const atualizarUtilizadorSchema = z.object({
  username: usernameSchema.optional(),
  password: passwordSchema.optional(),
  perfil: z.enum(PERFIS).optional()
}).strict().refine((dados) => Object.keys(dados).length > 0, "E necessario enviar pelo menos um campo");

export const idUtilizadorSchema = z.object({
  id: z.coerce.number().int().positive().max(2_147_483_647)
});

export const listarUtilizadoresSchema = z.object({
  page: z.coerce.number().int().positive().max(1_000_000).default(1),
  pageSize: z.coerce.number().int().positive().max(100).default(20)
}).strict();
