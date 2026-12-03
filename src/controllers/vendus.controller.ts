import type { Request, Response } from "express";
import { VendusService } from "../integrations/vendus/vendus.service";
import { dadosValidados } from "../middleware/validate.middleware";
import * as clienteRepositorio from "../repositories/cliente.repository";
import { assincrono } from "../utils/async-handler";
import { registarAuditoria } from "../utils/audit";
import { HttpError } from "../utils/http-error";
import type { z } from "zod";
import type { simularFaturaVendusSchema } from "../validators/vendus.validators";

const servico = new VendusService();

export const estado = (_req: Request, res: Response): void => {
  res.status(200).json(servico.estado());
};

export const sincronizarCliente = assincrono(
  async (req: Request, res: Response): Promise<void> => {
    const { params } = dadosValidados<unknown, unknown, { id: number }>(res);
    const cliente = await clienteRepositorio.encontrarPorId(params.id);
    if (!cliente) {
      throw new HttpError(404, "CLIENTE_NAO_ENCONTRADO", "Cliente nao encontrado");
    }

    const resultado = await servico.sincronizarCliente({
      id: cliente.id,
      nome: cliente.nome,
      nif: cliente.nif,
      email: cliente.email,
      morada: cliente.morada,
      vendusClienteId: cliente.vendus_cliente_id
    });
    if (resultado.criado) {
      const atualizado = await clienteRepositorio.atualizarVendusClienteId(params.id, resultado.vendusClienteId);
      if (!atualizado) {
        const existente = await clienteRepositorio.encontrarPorId(params.id);
        if (!existente) {
          throw new HttpError(404, "CLIENTE_NAO_ENCONTRADO", "Cliente nao encontrado");
        }
        if (!existente.vendus_cliente_id) {
          throw new HttpError(409, "CONFLICT", "Associacao Vendus alterada durante a sincronizacao");
        }
        resultado.vendusClienteId = existente.vendus_cliente_id;
        resultado.criado = false;
      }
    }
    registarAuditoria("vendus.cliente_sincronizado", {
      requestId: res.locals.requestId,
      atorId: req.autenticacao?.sub ?? null,
      clienteId: cliente.id,
      criado: resultado.criado
    });

    res.status(200).json({
      clienteId: cliente.id,
      vendusClienteId: resultado.vendusClienteId,
      criado: resultado.criado
    });
  }
);

export const estadoDocumento = assincrono(
  async (_req: Request, res: Response): Promise<void> => {
    const { params } = dadosValidados<unknown, unknown, { id: string }>(res);
    res.status(200).json(await servico.estadoDocumento(params.id));
  }
);

export const emitirDocumento = assincrono(
  async (req: Request, res: Response): Promise<void> => {
    const { body } = dadosValidados<z.output<typeof simularFaturaVendusSchema>>(res);
    registarAuditoria("vendus.emissao_tentada", {
      requestId: res.locals.requestId,
      atorId: req.autenticacao?.sub ?? null
    });
    if (!body) {
      await servico.emitirDocumento();
      return;
    }
    const resultado = await servico.simularDocumento(body);
    registarAuditoria("vendus.fatura_simulada", {
      requestId: res.locals.requestId, atorId: req.utilizador!.id, faturaId: resultado.fatura.id, criado: resultado.criado
    });
    res.status(resultado.criado ? 201 : 200).json({ ...resultado, simulado: true });
  }
);
