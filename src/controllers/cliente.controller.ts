import type { Request, Response } from "express";
import { dadosValidados } from "../middleware/validate.middleware";
import * as servico from "../services/cliente.service";
import type {
  AtualizarClienteRequest,
  CriarClienteRequest
} from "../types/cliente.types";
import type { ConsultaClientes } from "../services/cliente.service";
import { assincrono } from "../utils/async-handler";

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
  res.status(201).json(await servico.criarCliente(body));
});

export const atualizar = assincrono(async (req: Request, res: Response): Promise<void> => {
  const { body, params } = dadosValidados<AtualizarClienteRequest, unknown, { id: number }>(res);
  res.status(200).json(await servico.atualizarCliente(params.id, body));
});

export const eliminar = assincrono(async (req: Request, res: Response): Promise<void> => {
  const { params } = dadosValidados<unknown, unknown, { id: number }>(res);
  await servico.eliminarCliente(params.id);
  res.status(204).send();
});
