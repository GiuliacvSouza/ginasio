import type { NextFunction, Request, Response } from "express";
import { HttpError } from "../utils/http-error";

export function naoEncontrado(req: Request, _res: Response, next: NextFunction): void {
  next(new HttpError(404, "ROUTE_NOT_FOUND", `Rota ${req.method} ${req.path} nao existe`));
}
