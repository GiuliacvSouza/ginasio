import { dadosValidados } from "../middleware/validate.middleware";
import * as repositorio from "../repositories/utilizador.repository";
import { atualizarUtilizador, mapearUtilizador, registar } from "../services/auth.service";
import type { AtualizarUtilizadorRequest, RegistarUtilizadorRequest } from "../types/utilizador.types";
import { assincrono } from "../utils/async-handler";
import { registarAuditoria } from "../utils/audit";
import { HttpError } from "../utils/http-error";

type Parametros = { id: number };

export const listar = assincrono(async (_req, res) => {
  const { query: { page, pageSize } } = dadosValidados<unknown, { page: number; pageSize: number }>(res);
  const { linhas, total } = await repositorio.listar(page, pageSize);
  res.json({ data: linhas.map(mapearUtilizador), pagination: { page, pageSize, total, totalPages: Math.ceil(total / pageSize) } });
});

export const obter = assincrono(async (_req, res) => {
  const { params: { id } } = dadosValidados<unknown, unknown, Parametros>(res);
  const conta = await repositorio.encontrarPorId(id);
  if (!conta) throw new HttpError(404, "UTILIZADOR_NAO_ENCONTRADO", "Utilizador nao encontrado");
  res.json(mapearUtilizador(conta));
});

export const criar = assincrono(async (req, res) => {
  const { body } = dadosValidados<RegistarUtilizadorRequest>(res);
  const criado = await registar(body);
  registarAuditoria("utilizador.registado", {
    requestId: res.locals.requestId, atorId: req.utilizador!.id, utilizadorId: criado.id, perfil: criado.perfil
  });
  res.status(201).json(criado);
});

export const atualizar = assincrono(async (req, res) => {
  const { params: { id }, body } = dadosValidados<AtualizarUtilizadorRequest, unknown, Parametros>(res);
  const atualizado = await atualizarUtilizador(id, body);
  registarAuditoria("utilizador.atualizado", {
    requestId: res.locals.requestId, atorId: req.utilizador!.id, utilizadorId: id, campos: Object.keys(body).join(",")
  });
  res.json(atualizado);
});

export const eliminar = assincrono(async (req, res) => {
  const { params: { id } } = dadosValidados<unknown, unknown, Parametros>(res);
  if (!await repositorio.eliminar(id)) {
    throw new HttpError(404, "UTILIZADOR_NAO_ENCONTRADO", "Utilizador nao encontrado");
  }
  registarAuditoria("utilizador.eliminado", {
    requestId: res.locals.requestId, atorId: req.utilizador!.id, utilizadorId: id
  });
  res.status(204).send();
});
