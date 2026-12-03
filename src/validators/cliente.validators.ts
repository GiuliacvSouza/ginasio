import { z } from "zod";

export const estadoClienteSchema = z.enum(["NAO_PAGO", "PAGO", "CANCELADO"]);

const emailSchema = z.string().trim().email("Email invalido").max(254);
const nifSchema = z.string().regex(/^\d{9}$/, "NIF deve ter exatamente 9 digitos");
const textoOpcional = (tamanho: number) =>
  z.string().trim().min(1).max(tamanho).nullable().optional();

export const criarClienteSchema = z
  .object({
    nome: z.string().trim().min(1).max(200),
    email: emailSchema.nullable().optional(),
    morada: textoOpcional(500),
    nif: nifSchema.nullable().optional(),
    numeroCc: textoOpcional(30),
    genero: textoOpcional(50),
    estado: estadoClienteSchema
  })
  .strict();

export const atualizarClienteSchema = z
  .object({
    nome: z.string().trim().min(1).max(200).optional(),
    email: emailSchema.nullable().optional(),
    morada: textoOpcional(500),
    nif: nifSchema.nullable().optional(),
    numeroCc: textoOpcional(30),
    genero: textoOpcional(50),
    estado: estadoClienteSchema.optional()
  })
  .strict()
  .refine((dados) => Object.keys(dados).length > 0, {
    message: "E necessario enviar pelo menos um campo"
  });

export const listarClientesQuerySchema = z
  .object({
    page: z.coerce.number().int().positive().max(1_000_000).default(1),
    pageSize: z.coerce.number().int().positive().max(100).default(20),
    estado: estadoClienteSchema.optional(),
    q: z.string().trim().min(1).max(100).optional()
  })
  .strict();

export const idClienteSchema = z.object({
  id: z.coerce.number().int().positive()
});
