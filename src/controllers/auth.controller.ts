import type { NextFunction, Request, Response } from "express";
import { dadosValidados } from "../middleware/validate.middleware";
import { limparTentativas } from "../middleware/rate-limit.middleware";
import * as servico from "../services/auth.service";
import type {
  AutenticarUtilizadorRequest
} from "../types/utilizador.types";
import { assincrono } from "../utils/async-handler";
import { registarAuditoria } from "../utils/audit";
import { revogarSessoes } from "../repositories/utilizador.repository";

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

export const logout = assincrono(async (req: Request, res: Response): Promise<void> => {
  const token = req.autenticacao;
  if (token) {
    await revogarSessoes(token.sub, token.versaoSessao);
    registarAuditoria("auth.logout", { requestId: res.locals.requestId, utilizadorId: token.sub });
  }
  res.status(204).send();
});

export const eu = (req: Request, res: Response): void => {
  res.status(200).json(servico.mapearUtilizador(req.utilizador!));
};

export const verificarBootstrap = (req: Request, _res: Response, next: NextFunction): void => {
  servico.validarSegredoBootstrap(req.header("Authorization"));
  next();
};

export const bootstrap = assincrono(async (_req: Request, res: Response): Promise<void> => {
  const { body } = dadosValidados<AutenticarUtilizadorRequest>(res);
  const criado = await servico.inicializarAdmin(body);
  registarAuditoria("auth.bootstrap_admin", {
    requestId: res.locals.requestId,
    utilizadorId: criado.id
  });
  res.status(201).json(criado);
});
