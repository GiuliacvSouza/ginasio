import { z } from "zod";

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

export const registarUtilizadorSchema = autenticarSchema;
