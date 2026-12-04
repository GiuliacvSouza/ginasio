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

function restricaoPostgres(erro: unknown): string | undefined {
  if (typeof erro === "object" && erro !== null && "constraint" in erro) {
    const restricao = (erro as { constraint: unknown }).constraint;
    return typeof restricao === "string" ? restricao : undefined;
  }
  return undefined;
}

function conflitoUnicidade(restricao: string | undefined): { code: string; message: string } {
  switch (restricao) {
    case "uq_cliente_nif":
      return { code: "NIF_DUPLICADO", message: "Ja existe um cliente com este NIF" };
    case "uq_lead_email":
    case "uq_lead_email_lower":
      return { code: "LEAD_EMAIL_DUPLICADO", message: "Ja existe um lead com este email" };
    case "uq_utilizador_username":
      return { code: "USERNAME_DUPLICADO", message: "Ja existe um utilizador com este username" };
    case "uq_fatura_vendus_documento_id":
      return {
        code: "FATURA_VENDUS_DUPLICADA",
        message: "Ja existe uma fatura com este documento Vendus"
      };
    default:
      return { code: "CONFLICT", message: "Registo duplicado" };
  }
}

function erroHttpConhecido(erro: unknown): { status: number; code: string; message: string } | null {
  if (typeof erro !== "object" || erro === null) return null;
  const registo = erro as { type?: unknown; status?: unknown; statusCode?: unknown };
  const statusRaw = typeof registo.status === "number" ? registo.status : typeof registo.statusCode === "number" ? registo.statusCode : undefined;
  const type = typeof registo.type === "string" ? registo.type : undefined;
  if (type === "entity.parse.failed" || (erro instanceof SyntaxError && statusRaw === 400)) {
    return { status: 400, code: "INVALID_JSON", message: "Corpo JSON invalido" };
  }
  if (type === "entity.too.large" || statusRaw === 413) {
    return { status: 413, code: "PAYLOAD_TOO_LARGE", message: "Corpo do pedido excede o limite permitido" };
  }
  return null;
}

export function manipuladorErros(
  erro: unknown,
  req: Request,
  res: Response,
  _next: NextFunction
): void {
  const requestId = typeof res.locals.requestId === "string" ? res.locals.requestId : undefined;

  const erroHttp = erroHttpConhecido(erro);
  if (erroHttp) {
    const resposta: ErroResponse = {
      error: {
        code: erroHttp.code,
        message: erroHttp.message,
        ...(requestId === undefined ? {} : { requestId })
      }
    };
    res.status(erroHttp.status).json(resposta);
    return;
  }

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
        ...(erro.details === undefined ? {} : { details: erro.details }),
        ...(requestId === undefined ? {} : { requestId })
      }
    };
    res.status(erro.status).json(resposta);
    return;
  }

  const codigo = codigoPostgres(erro);
  const esquema = codigo === "42P01" || codigo === "42703";
  const indisponivel = codigo !== undefined && (
    /^(08|28)/.test(codigo) ||
    ["3D000", "57P01", "57P02", "57P03", "53300", "ECONNREFUSED", "ECONNRESET", "ENOTFOUND",
      "ETIMEDOUT", "EAI_AGAIN", "SELF_SIGNED_CERT_IN_CHAIN", "UNABLE_TO_VERIFY_LEAF_SIGNATURE"].includes(codigo)
  );
  const timeoutBd = erro instanceof Error && [
    "Query read timeout", "Connection terminated due to connection timeout"
  ].includes(erro.message);
  if (esquema || indisponivel || timeoutBd) {
    const code = esquema ? "DATABASE_SCHEMA_INCOMPATIVEL" : "DATABASE_UNAVAILABLE";
    console.error(JSON.stringify({ tipo: "database", evento: code, codigo, requestId, metodo: req.method }));
    res.status(503).json({ error: { code, message: "Base de dados temporariamente indisponivel", requestId } });
    return;
  }
  if (codigo === "23505") {
    const conflito = conflitoUnicidade(restricaoPostgres(erro));
    const resposta: ErroResponse = {
      error: { code: conflito.code, message: conflito.message, ...(requestId === undefined ? {} : { requestId }) }
    };
    res.status(409).json(resposta);
    return;
  }
  const clienteComDependencias = req.method === "DELETE" &&
    ["fk_lead_cliente", "fk_fatura_cliente"].includes(restricaoPostgres(erro) ?? "");
  // ON DELETE RESTRICT can return restrict_violation instead of foreign_key_violation.
  if (codigo === "23503" || (codigo === "23001" && clienteComDependencias)) {
    const resposta: ErroResponse = {
      error: {
        code: clienteComDependencias ? "CLIENTE_COM_DEPENDENCIAS" : "FK_VIOLATION",
        message: clienteComDependencias
          ? "Nao e possivel eliminar um cliente com faturas ou leads associados"
          : "Nao e possivel referenciar um registo inexistente ou remover um registo com dependencias",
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

  console.error(JSON.stringify({
    tipo: "erro",
    requestId,
    metodo: req.method,
    rota: req.route?.path,
    categoria: erro instanceof Error ? erro.constructor.name : "desconhecido",
    codigo: codigo && /^[A-Z0-9_]{1,48}$/.test(codigo) ? codigo : undefined
  }));
  const resposta: ErroResponse = {
    error: {
      code: "INTERNAL_ERROR",
      message: "Erro interno do servidor",
      ...(requestId === undefined ? {} : { requestId })
    }
  };
  res.status(500).json(resposta);
}
