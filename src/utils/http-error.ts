import type { ErroApi } from "../types/api.types";

export class HttpError extends Error {
  constructor(
    public readonly status: number,
    public readonly code: string,
    message: string,
    public readonly details?: ErroApi["details"]
  ) {
    super(message);
    this.name = "HttpError";
  }
}

export const erroNaoEncontrado = (recurso: string): HttpError =>
  new HttpError(404, "NOT_FOUND", `${recurso} nao encontrado`);

export const erroConflito = (mensagem: string, code = "CONFLICT"): HttpError =>
  new HttpError(409, code, mensagem);
