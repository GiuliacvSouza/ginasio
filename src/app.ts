import cors from "cors";
import express, { type Express } from "express";
import helmet from "helmet";
import { env } from "./config/env";
import { manipuladorErros } from "./middleware/error.middleware";
import { naoEncontrado } from "./middleware/not-found.middleware";
import { identificadorPedido } from "./middleware/request-id.middleware";
import { rotasApi } from "./routes";
import { rotasSaude } from "./routes/health.routes";

export function criarApp(): Express {
  const app = express();
  const origens = env.CORS_ORIGINS.split(",")
    .map((origem) => origem.trim())
    .filter((origem) => origem.length > 0);

  app.disable("x-powered-by");
  app.set("trust proxy", env.TRUST_PROXY_HOPS || false);
  app.use(identificadorPedido);
  app.use(helmet());
  app.use(
    cors({
      origin: origens.length > 0 ? origens : false,
      methods: ["GET", "POST", "PATCH", "DELETE", "OPTIONS"],
      allowedHeaders: ["Content-Type", "Authorization", "X-Request-Id"],
      exposedHeaders: ["X-Request-Id", "Retry-After"],
      credentials: false,
      maxAge: 600
    })
  );
  app.use(express.json({ limit: "100kb" }));

  app.use("/health", rotasSaude);
  app.use("/api/v1", rotasApi);

  app.use(naoEncontrado);
  app.use(manipuladorErros);
  return app;
}
