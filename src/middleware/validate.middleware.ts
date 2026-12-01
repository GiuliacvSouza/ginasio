import type { NextFunction, Request, Response } from "express";
import type { ZodType } from "zod";

interface Esquemas {
  body?: ZodType;
  query?: ZodType;
  params?: ZodType;
}

export interface DadosValidados<TBody = unknown, TQuery = unknown, TParams = unknown> {
  body: TBody;
  query: TQuery;
  params: TParams;
}

export function validar(esquemas: Esquemas) {
  return (req: Request, res: Response, next: NextFunction): void => {
    const dados = {
      body: esquemas.body ? esquemas.body.parse(req.body) : req.body,
      query: esquemas.query ? esquemas.query.parse(req.query) : req.query,
      params: esquemas.params ? esquemas.params.parse(req.params) : req.params
    };
    res.locals.validados = dados;
    next();
  };
}

export function dadosValidados<
  TBody = unknown,
  TQuery = unknown,
  TParams = unknown
>(res: Response): DadosValidados<TBody, TQuery, TParams> {
  return res.locals.validados as DadosValidados<TBody, TQuery, TParams>;
}
