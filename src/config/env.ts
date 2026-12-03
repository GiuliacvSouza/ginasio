import dotenv from "dotenv";
import { z } from "zod";

dotenv.config();

const booleano = z
  .enum(["true", "false"])
  .default("false")
  .transform((valor) => valor === "true");

const esquemaAmbiente = z
  .object({
    NODE_ENV: z.enum(["development", "test", "production"]).default("development"),
    PORT: z.coerce.number().int().min(1).max(65535).default(3000),
    DATABASE_URL: z.string().min(1, "DATABASE_URL e obrigatoria"),
    DB_SSL: booleano,
    CORS_ORIGINS: z.string().default(""),
    JWT_SECRET: z.string().min(32, "JWT_SECRET deve ter pelo menos 32 caracteres"),
    JWT_EXPIRES_IN_SEGUNDOS: z.coerce.number().int().positive().default(3600),
    JWT_ISSUER: z.string().min(1).default("api-clientes"),
    JWT_AUDIENCE: z.string().min(1).default("mendix"),
    ADMIN_BOOTSTRAP_SECRET: z.union([z.literal(""), z.string().regex(/^[A-Za-z0-9_-]{32,128}$/)]).default(""),
    TRUST_PROXY_HOPS: z.coerce.number().int().min(0).max(10).default(0),
    LOGIN_MAX_ATTEMPTS: z.coerce.number().int().positive().default(5),
    LOGIN_WINDOW_MS: z.coerce.number().int().positive().default(900000),
    VENDUS_MODE: z.enum(["mock", "live"]).default("mock"),
    VENDUS_BASE_URL: z.string().url().default("https://www.vendus.pt/ws/v1.1"),
    VENDUS_API_KEY: z.string().default(""),
    VENDUS_TIMEOUT_MS: z.coerce.number().int().positive().default(5000),
    VENDUS_DOCUMENT_MODE: z.enum(["tests", "normal"]).default("tests"),
    EMAIL_ENABLED: booleano,
    SMTP_HOST: z.string().min(1).default("localhost"),
    SMTP_PORT: z.coerce.number().int().min(1).max(65535).default(1025),
    SMTP_SECURE: booleano,
    SMTP_USER: z.string().default(""),
    SMTP_PASS: z.string().default(""),
    EMAIL_FROM: z.string().min(1).default("Ginasio <no-reply@ginasio.local>"),
    EMAIL_AUTOMATION_INTERVAL_MS: z.coerce
      .number()
      .int()
      .min(60000)
      .default(3600000)
  })
  .superRefine((dados, contexto) => {
    if (dados.SMTP_USER.length > 0 && dados.SMTP_PASS.length === 0) {
      contexto.addIssue({
        code: z.ZodIssueCode.custom,
        path: ["SMTP_PASS"],
        message: "SMTP_PASS e obrigatoria quando SMTP_USER esta definido"
      });
    }
  })
  .superRefine((dados, contexto) => {
    if (dados.VENDUS_MODE === "live" && dados.VENDUS_API_KEY.length === 0) {
      contexto.addIssue({
        code: z.ZodIssueCode.custom,
        path: ["VENDUS_API_KEY"],
        message: "VENDUS_API_KEY e obrigatoria quando VENDUS_MODE=live"
      });
    }
  });

const resultado = esquemaAmbiente.safeParse(process.env);

if (!resultado.success) {
  console.error(
    "[config] Variaveis de ambiente invalidas:",
    resultado.error.flatten().fieldErrors
  );
  throw new Error("Configuracao de ambiente invalida");
}

export const env = resultado.data;
