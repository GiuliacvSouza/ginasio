import type { NextFunction, Request, Response } from "express";
import { ZodError } from "zod";
import { HttpError } from "../utils/http-error";
import type { ErroResponse } from "../types/api.types";

function codigoPostgres(erro: unknown): string | undefined {
  if (typeof erro === "object" && erro !== null && "code" in erro) {
    const codigo = (erro as { code: unknown }).code;
    return typeof codigo === "string" ? codigo : undefined;
  }
  return undefined;
}

export function manipuladorErros(
  erro: unknown,
  req: Request,
  res: Response,
  _next: NextFunction
): void {
  const requestId = typeof res.locals.requestId === "string" ? res.locals.requestId : undefined;

  if (erro instanceof ZodError) {
    const resposta: ErroResponse = {
      error: {
        code: "VALIDATION_ERROR",
        message: "Dados de entrada invalidos",
        details: erro.issues.map((issue) => ({
          field: issue.path.join("."),
          message: issue.message,
          code: issue.code
        })),
        requestId
      }
    };
    res.status(400).json(resposta);
    return;
  }

  if (erro instanceof HttpError) {
    const resposta: ErroResponse = {
      error: {
        code: erro.code,
        message: erro.message,
        ...(erro.details === undefined ? {} : { details: erro.details as never }),
        ...(requestId === undefined ? {} : { requestId })
      }
    };
    res.status(erro.status).json(resposta);
    return;
  }

  const codigo = codigoPostgres(erro);
  if (codigo === "23505") {
    const resposta: ErroResponse = {
      error: { code: "CONFLICT", message: "Registo duplicado", requestId }
    };
    res.status(409).json(resposta);
    return;
  }
  if (codigo === "23503") {
    const resposta: ErroResponse = {
      error: {
        code: "FK_VIOLATION",
        message: "Nao e possivel referenciar um registo inexistente ou remover um registo com dependencias",
        requestId
      }
    };
    res.status(409).json(resposta);
    return;
  }
  if (codigo === "23514" || codigo === "22003" || codigo === "22P02") {
    const resposta: ErroResponse = {
      error: { code: "VALIDATION_ERROR", message: "Valor fora do formato permitido", requestId }
    };
    res.status(400).json(resposta);
    return;
  }

  console.error(
    `[erro] requestId=${requestId ?? "desconhecido"} rota=${req.method} ${req.path} mensagem=${
      erro instanceof Error ? erro.message : "erro desconhecido"
    }`
  );
  const resposta: ErroResponse = {
    error: {
      code: "INTERNAL_ERROR",
      message: "Erro interno do servidor",
      ...(requestId === undefined ? {} : { requestId })
    }
  };
  res.status(500).json(resposta);
}
