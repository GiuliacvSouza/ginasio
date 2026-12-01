import type { NextFunction, Request, Response } from "express";
import { env } from "../config/env";
import { HttpError } from "../utils/http-error";

interface Registo {
  tentativas: number;
  expiraEm: number;
}

const tentativas = new Map<string, Registo>();

function chave(req: Request): string {
  const utilizador = typeof req.body?.username === "string" ? req.body.username : "";
  return `${req.ip ?? "desconhecido"}:${utilizador.toLowerCase()}`;
}

export function limiteTentativasLogin(req: Request, res: Response, next: NextFunction): void {
  const agora = Date.now();
  const chaveActual = chave(req);
  const registo = tentativas.get(chaveActual);

  if (registo && registo.expiraEm > agora) {
    if (registo.tentativas >= env.LOGIN_MAX_ATTEMPTS) {
      const segundos = Math.ceil((registo.expiraEm - agora) / 1000);
      const erro = new HttpError(429, "TOO_MANY_ATTEMPTS", "Demasiadas tentativas de login");
      res.setHeader("Retry-After", String(segundos));
      next(erro);
      return;
    }
  } else {
    tentativas.set(chaveActual, { tentativas: 0, expiraEm: agora + env.LOGIN_WINDOW_MS });
  }

  next();
}

export function registarTentativaFalhada(req: Request): void {
  const chaveActual = chave(req);
  const agora = Date.now();
  const registo = tentativas.get(chaveActual);
  if (!registo || registo.expiraEm <= agora) {
    tentativas.set(chaveActual, { tentativas: 1, expiraEm: agora + env.LOGIN_WINDOW_MS });
    return;
  }
  registo.tentativas += 1;
}

export function limparTentativas(req: Request): void {
  tentativas.delete(chave(req));
}

export function reiniciarTentativas(): void {
  tentativas.clear();
}
