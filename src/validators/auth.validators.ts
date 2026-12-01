import { z } from "zod";

const usernameSchema = z.string().trim().min(3).max(100);
const passwordSchema = z.string().min(10).max(128);

export const autenticarSchema = z
  .object({
    username: usernameSchema,
    password: passwordSchema
  })
  .strict();

export const registarUtilizadorSchema = autenticarSchema;
