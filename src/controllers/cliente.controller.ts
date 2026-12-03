import type { Request, Response } from "express";
import { dadosValidados } from "../middleware/validate.middleware";
import * as servico from "../services/cliente.service";
import type {
  AtualizarClienteRequest,
  ClienteResponse,
  CriarClienteRequest
} from "../types/cliente.types";
import type { ConsultaClientes } from "../services/cliente.service";
import { assincrono } from "../utils/async-handler";
import { registarAuditoria } from "../utils/audit";
import { HttpError } from "../utils/http-error";

function limitarDados(cliente: ClienteResponse): ClienteResponse {
  return { ...cliente, email: null, morada: null, nif: null, numeroCc: null, genero: null, vendusClienteId: null };
}

export const listar = assincrono(async (req: Request, res: Response): Promise<void> => {
  const { query } = dadosValidados<unknown, ConsultaClientes>(res);
  const limitado = req.utilizador?.perfil === "VISUALIZADOR";
  const lista = await servico.listarClientes({ ...query, pesquisarEmail: !limitado });
  res.status(200).json(limitado ? { ...lista, data: lista.data.map(limitarDados) } : lista);
});

export const obter = assincrono(async (req: Request, res: Response): Promise<void> => {
  const { params } = dadosValidados<unknown, unknown, { id: number }>(res);
  const cliente = await servico.obterCliente(params.id);
  res.status(200).json(req.utilizador?.perfil === "VISUALIZADOR" ? limitarDados(cliente) : cliente);
});

export const criar = assincrono(async (req: Request, res: Response): Promise<void> => {
  const { body } = dadosValidados<CriarClienteRequest>(res);
  if (req.utilizador?.perfil !== "ADMIN" && body.estado !== "NAO_PAGO") {
    throw new HttpError(403, "PERMISSAO_INSUFICIENTE", "So um administrador pode definir outro estado inicial");
  }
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
  if (req.utilizador?.perfil !== "ADMIN" && body.estado !== undefined) {
    throw new HttpError(403, "PERMISSAO_INSUFICIENTE", "So um administrador pode alterar o estado de pagamento");
  }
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
