import type { Request, Response } from "express";
import { dadosValidados } from "../middleware/validate.middleware";
import { limparTentativas } from "../middleware/rate-limit.middleware";
import * as servico from "../services/auth.service";
import type {
  AutenticarUtilizadorRequest,
  RegistarUtilizadorRequest
} from "../types/utilizador.types";
import { assincrono } from "../utils/async-handler";
import { registarAuditoria } from "../utils/audit";

export const login = assincrono(async (req: Request, res: Response): Promise<void> => {
  const { body } = dadosValidados<AutenticarUtilizadorRequest>(res);
  try {
    const sessao = await servico.autenticar(body);
    limparTentativas(req);
    registarAuditoria("auth.login_sucesso", {
      requestId: res.locals.requestId,
      utilizadorId: sessao.utilizador.id
    });
    res.status(200).json(sessao);
  } catch (erro) {
    registarAuditoria("auth.login_falhado", { requestId: res.locals.requestId });
    throw erro;
  }
});

export const logout = (_req: Request, res: Response): void => {
  res.status(204).send();
};

export const eu = assincrono(async (req: Request, res: Response): Promise<void> => {
  const id = req.autenticacao?.sub;
  if (id === undefined) {
    res.status(401).json({ error: { code: "UNAUTHENTICATED", message: "Token invalido" } });
    return;
  }
  res.status(200).json(await servico.obterPorId(id));
});

export const registar = assincrono(async (req: Request, res: Response): Promise<void> => {
  const { body } = dadosValidados<RegistarUtilizadorRequest>(res);
  const criado = await servico.registar(body);
  registarAuditoria("utilizador.registado", {
    requestId: res.locals.requestId,
    atorId: req.autenticacao?.sub ?? null,
    utilizadorId: criado.id
  });
  res.status(201).json(criado);
});
