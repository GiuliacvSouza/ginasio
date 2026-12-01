import { randomUUID } from "node:crypto";
import type { NextFunction, Request, Response } from "express";

export function identificadorPedido(req: Request, res: Response, next: NextFunction): void {
  const cabecalho = req.header("x-request-id");
  const id = cabecalho && /^[a-zA-Z0-9-]{1,64}$/.test(cabecalho) ? cabecalho : randomUUID();
  res.locals.requestId = id;
  res.setHeader("X-Request-Id", id);
  next();
}
