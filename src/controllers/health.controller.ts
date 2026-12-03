import type { Request, Response } from "express";
import { verificarBaseDados } from "../config/database";
import { assincrono } from "../utils/async-handler";
import type { HealthDatabaseResponse, HealthResponse } from "../types/api.types";
import { encontrarPorId } from "../repositories/utilizador.repository";
import { HttpError } from "../utils/http-error";

export const health = (_req: Request, res: Response): void => {
  const resposta: HealthResponse = {
    status: "ok",
    uptimeSeconds: Math.round(process.uptime()),
    timestamp: new Date().toISOString(),
    version: "0.1.0",
    ...(/^[a-f0-9]{7,64}$/i.test(process.env.RENDER_GIT_COMMIT ?? "") ? { revision: process.env.RENDER_GIT_COMMIT } : {})
  };
  res.status(200).json(resposta);
};

export const healthBaseDados = assincrono(async (req: Request, res: Response): Promise<void> => {
  const resultado = await verificarBaseDados();
  if (resultado.disponivel) {
    const token = req.autenticacao!;
    const conta = await encontrarPorId(token.sub);
    if (!conta || conta.versao_sessao !== token.versaoSessao) {
      throw new HttpError(401, "UNAUTHENTICATED", "Sessao invalida ou revogada");
    }
  }
  const resposta: HealthDatabaseResponse = {
    status: resultado.disponivel ? "ok" : "error",
    database: resultado.disponivel ? "connected" : "unavailable",
    latencyMs: resultado.latenciaMs
  };
  res.status(resultado.disponivel ? 200 : 503).json(resposta);
});
