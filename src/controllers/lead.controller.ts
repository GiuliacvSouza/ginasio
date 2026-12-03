import type { Request, Response } from "express";
import { dadosValidados } from "../middleware/validate.middleware";
import * as servico from "../services/lead.service";
import type { ConsultaLeads } from "../services/lead.service";
import type { AtualizarLeadRequest, CriarLeadRequest, LeadResponse } from "../types/lead.types";
import { assincrono } from "../utils/async-handler";
import { registarAuditoria } from "../utils/audit";
import { HttpError } from "../utils/http-error";

function limitarEmail(lead: LeadResponse) {
  return { ...lead, email: null };
}

export const listar = assincrono(async (req: Request, res: Response): Promise<void> => {
  const { query } = dadosValidados<unknown, ConsultaLeads>(res);
  const lista = await servico.listarLeads(query);
  res.json(req.utilizador?.perfil === "VISUALIZADOR" ? { ...lista, data: lista.data.map(limitarEmail) } : lista);
});

export const listarPorCliente = assincrono(async (req: Request, res: Response): Promise<void> => {
  const { query, params } = dadosValidados<unknown, ConsultaLeads, { id: number }>(res);
  const lista = await servico.listarLeadsPorCliente(params.id, query.page, query.pageSize);
  res.json(req.utilizador?.perfil === "VISUALIZADOR" ? { ...lista, data: lista.data.map(limitarEmail) } : lista);
});

export const obter = assincrono(async (req: Request, res: Response): Promise<void> => {
  const { params } = dadosValidados<unknown, unknown, { id: number }>(res);
  const lead = await servico.obterLead(params.id);
  res.json(req.utilizador?.perfil === "VISUALIZADOR" ? limitarEmail(lead) : lead);
});

export const criar = assincrono(async (req: Request, res: Response): Promise<void> => {
  const { body } = dadosValidados<CriarLeadRequest>(res);
  const criado = await servico.criarLead(body);
  registarAuditoria("lead.criado", {
    requestId: res.locals.requestId,
    atorId: req.autenticacao?.sub ?? null,
    leadId: criado.id,
    indicadoPorId: criado.indicadoPorId
  });
  res.status(201).json(criado);
});

export const atualizar = assincrono(async (req: Request, res: Response): Promise<void> => {
  const { body, params } = dadosValidados<AtualizarLeadRequest, unknown, { id: number }>(res);
  if (body.estado === undefined) {
    throw new HttpError(400, "PEDIDO_INVALIDO", "Estado obrigatorio");
  }
  const atualizado = await servico.atualizarEstadoLead(params.id, body.estado);
  registarAuditoria("lead.estado_alterado", {
    requestId: res.locals.requestId,
    atorId: req.autenticacao?.sub ?? null,
    leadId: params.id,
    estado: atualizado.estado
  });
  res.status(200).json(atualizado);
});

export const registarTentativa = assincrono(
  async (req: Request, res: Response): Promise<void> => {
    const { params } = dadosValidados<unknown, unknown, { id: number }>(res);
    const resultado = await servico.registarTentativaContacto(params.id);
    registarAuditoria("lead.tentativa_contacto", {
      requestId: res.locals.requestId,
      atorId: req.autenticacao?.sub ?? null,
      leadId: params.id,
      tentativasContacto: resultado.tentativasContacto
    });
    res.status(200).json(resultado);
  }
);

export const eliminar = assincrono(async (req: Request, res: Response): Promise<void> => {
  const { params } = dadosValidados<unknown, unknown, { id: number }>(res);
  await servico.eliminarLead(params.id);
  registarAuditoria("lead.eliminado", {
    requestId: res.locals.requestId,
    atorId: req.autenticacao?.sub ?? null,
    leadId: params.id
  });
  res.status(204).send();
});
