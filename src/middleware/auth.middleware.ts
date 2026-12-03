import type { NextFunction, Request, Response } from "express";
import jwt from "jsonwebtoken";
import { env } from "../config/env";
import type { Perfil, RegistoUtilizador, TokenPayload } from "../types/utilizador.types";
import { encontrarPorId } from "../repositories/utilizador.repository";
import { assincrono } from "../utils/async-handler";
import { HttpError } from "../utils/http-error";

declare global {
  namespace Express {
    interface Request {
      autenticacao?: TokenPayload;
      utilizador?: RegistoUtilizador;
    }
  }
}

function extrairToken(req: Request): string {
  const cabecalho = req.header("authorization");
  if (!cabecalho || !/^Bearer\s+\S+$/i.test(cabecalho)) {
    throw new HttpError(401, "UNAUTHENTICATED", "Token Bearer ausente");
  }
  return cabecalho.replace(/^Bearer\s+/i, "");
}

export function autenticar(req: Request, _res: Response, next: NextFunction): void {
  try {
    const token = extrairToken(req);
    const verificado: unknown = jwt.verify(token, env.JWT_SECRET, {
      algorithms: ["HS256"],
      issuer: env.JWT_ISSUER,
      audience: env.JWT_AUDIENCE
    });
    if (
      typeof verificado !== "object" ||
      verificado === null ||
      !("sub" in verificado) ||
      !("username" in verificado) ||
      !("exp" in verificado) ||
      !("versaoSessao" in verificado) ||
      typeof verificado.versaoSessao !== "number" ||
      !Number.isSafeInteger(verificado.versaoSessao) ||
      verificado.versaoSessao < 0 ||
      typeof verificado.exp !== "number" ||
      !Number.isSafeInteger(verificado.exp) ||
      typeof verificado.sub !== "number" ||
      !Number.isSafeInteger(verificado.sub) ||
      verificado.sub < 1 ||
      verificado.sub > 2_147_483_647 ||
      typeof verificado.username !== "string"
    ) {
      throw new Error("Payload invalido");
    }
    req.autenticacao = verificado as TokenPayload;
    next();
  } catch {
    next(new HttpError(401, "UNAUTHENTICATED", "Token invalido ou expirado"));
  }
}

export const validarSessao = assincrono(async (req: Request, _res: Response, next: NextFunction) => {
  const token = req.autenticacao;
  const conta = token && await encontrarPorId(token.sub);
  if (!conta || conta.versao_sessao !== token.versaoSessao) {
    throw new HttpError(401, "UNAUTHENTICATED", "Sessao invalida ou revogada");
  }
  req.utilizador = conta;
  next();
});

export function autorizar(...perfis: Perfil[]) {
  return (req: Request, _res: Response, next: NextFunction): void => {
    if (!req.utilizador || !perfis.includes(req.utilizador.perfil)) {
      next(new HttpError(403, "PERMISSAO_INSUFICIENTE", "Perfil sem permissao para esta operacao"));
      return;
    }
    next();
  };
}
