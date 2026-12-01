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
    const verificado: unknown = jwt.verify(token, env.JWT_SECRET);
    if (
      typeof verificado !== "object" ||
      verificado === null ||
      !("sub" in verificado) ||
      !("username" in verificado) ||
      typeof verificado.sub !== "number" ||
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
