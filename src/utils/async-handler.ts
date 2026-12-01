import type { NextFunction, Request, RequestHandler, Response } from "express";

export function assincrono(
  manipulador: (req: Request, res: Response, next: NextFunction) => Promise<unknown>
): RequestHandler {
  return (req, res, next) => {
    void manipulador(req, res, next).catch(next);
  };
}
