import type { Request, Response } from "express";
import { dadosValidados } from "../middleware/validate.middleware";
import * as servico from "../services/fatura.service";
import type { ConsultaFaturas } from "../services/fatura.service";
import type { AtualizarFaturaRequest, CriarFaturaRequest } from "../types/fatura.types";
import { assincrono } from "../utils/async-handler";
import { registarAuditoria } from "../utils/audit";

export const listar = assincrono(async (_req: Request, res: Response): Promise<void> => {
  const { query } = dadosValidados<unknown, ConsultaFaturas>(res);
  res.status(200).json(await servico.listarFaturas(query));
});

export const listarPorCliente = assincrono(
  async (_req: Request, res: Response): Promise<void> => {
    const { query, params } = dadosValidados<unknown, ConsultaFaturas, { id: number }>(res);
    res
      .status(200)
      .json(await servico.listarFaturasPorCliente(params.id, query.page, query.pageSize));
  }
);

export const obter = assincrono(async (_req: Request, res: Response): Promise<void> => {
  const { params } = dadosValidados<unknown, unknown, { id: number }>(res);
  res.status(200).json(await servico.obterFatura(params.id));
});

export const criar = assincrono(async (req: Request, res: Response): Promise<void> => {
  const { body } = dadosValidados<CriarFaturaRequest>(res);
  const criada = await servico.criarFatura(body);
  registarAuditoria("fatura.criada", {
    requestId: res.locals.requestId,
    atorId: req.autenticacao?.sub ?? null,
    faturaId: criada.id,
    clienteId: criada.clienteId
  });
  res.status(201).json(criada);
});

export const atualizar = assincrono(async (req: Request, res: Response): Promise<void> => {
  const { body, params } = dadosValidados<AtualizarFaturaRequest, unknown, { id: number }>(res);
  const atualizada = await servico.atualizarFatura(params.id, body);
  registarAuditoria("fatura.atualizada", {
    requestId: res.locals.requestId,
    atorId: req.autenticacao?.sub ?? null,
    faturaId: params.id,
    campos: Object.keys(body).join(",")
  });
  res.status(200).json(atualizada);
});
