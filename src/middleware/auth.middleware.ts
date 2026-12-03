import type { NextFunction, Request, Response } from "express";
import jwt from "jsonwebtoken";
import { env } from "../config/env";
import type { TokenPayload } from "../types/utilizador.types";
import { HttpError } from "../utils/http-error";

declare global {
  namespace Express {
    interface Request {
      autenticacao?: TokenPayload;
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
