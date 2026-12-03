import type { Request, Response } from "express";
import { dadosValidados } from "../middleware/validate.middleware";
import * as servico from "../services/cliente.service";
import type {
  AtualizarClienteRequest,
  CriarClienteRequest
} from "../types/cliente.types";
import type { ConsultaClientes } from "../services/cliente.service";
import { assincrono } from "../utils/async-handler";
import { registarAuditoria } from "../utils/audit";

export const listar = assincrono(async (_req: Request, res: Response): Promise<void> => {
  const { query } = dadosValidados<unknown, ConsultaClientes>(res);
  res.status(200).json(await servico.listarClientes(query));
});

export const obter = assincrono(async (req: Request, res: Response): Promise<void> => {
  const { params } = dadosValidados<unknown, unknown, { id: number }>(res);
  res.status(200).json(await servico.obterCliente(params.id));
});

export const criar = assincrono(async (req: Request, res: Response): Promise<void> => {
  const { body } = dadosValidados<CriarClienteRequest>(res);
  const criado = await servico.criarCliente(body);
  registarAuditoria("cliente.criado", {
    requestId: res.locals.requestId,
    atorId: req.autenticacao?.sub ?? null,
    clienteId: criado.id
  });
  res.status(201).json(criado);
});

export const atualizar = assincrono(async (req: Request, res: Response): Promise<void> => {
  const { body, params } = dadosValidados<AtualizarClienteRequest, unknown, { id: number }>(res);
  const atualizado = await servico.atualizarCliente(params.id, body);
  registarAuditoria("cliente.atualizado", {
    requestId: res.locals.requestId,
    atorId: req.autenticacao?.sub ?? null,
    clienteId: params.id,
    campos: Object.keys(body).join(",")
  });
  res.status(200).json(atualizado);
});

export const eliminar = assincrono(async (req: Request, res: Response): Promise<void> => {
  const { params } = dadosValidados<unknown, unknown, { id: number }>(res);
  await servico.eliminarCliente(params.id);
  registarAuditoria("cliente.eliminado", {
    requestId: res.locals.requestId,
    atorId: req.autenticacao?.sub ?? null,
    clienteId: params.id
  });
  res.status(204).send();
});
