import type { Request, Response } from "express";
import { verificarBaseDados } from "../config/database";
import { assincrono } from "../utils/async-handler";
import type { HealthDatabaseResponse, HealthResponse } from "../types/api.types";

export const health = (_req: Request, res: Response): void => {
  const resposta: HealthResponse = {
    status: "ok",
    uptimeSeconds: Math.round(process.uptime()),
    timestamp: new Date().toISOString(),
    version: "0.1.0"
  };
  res.status(200).json(resposta);
};

export const healthBaseDados = assincrono(async (_req: Request, res: Response): Promise<void> => {
  const resultado = await verificarBaseDados();
  const resposta: HealthDatabaseResponse = {
    status: resultado.disponivel ? "ok" : "error",
    database: resultado.disponivel ? "connected" : "unavailable",
    latencyMs: resultado.latenciaMs
  };
  res.status(resultado.disponivel ? 200 : 503).json(resposta);
});
