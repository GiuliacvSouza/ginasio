import type { NextFunction, Request, Response } from "express";
import { env } from "../config/env";
import { HttpError } from "../utils/http-error";

interface Registo {
  tentativas: number;
  expiraEm: number;
}

const tentativas = new Map<string, Registo>();
const INTERVALO_LIMPEZA_MS = Math.max(60_000, env.LOGIN_WINDOW_MS);

function chave(req: Request): string {
  const utilizador = typeof req.body?.username === "string" ? req.body.username.trim() : "";
  return `${req.ip ?? "desconhecido"}:${utilizador.toLowerCase()}`;
}

function limparExpirados(agora: number): void {
  for (const [chaveActual, registo] of tentativas) {
    if (registo.expiraEm <= agora) {
      tentativas.delete(chaveActual);
    }
  }
}

const temporizadorLimpeza = setInterval(() => limparExpirados(Date.now()), INTERVALO_LIMPEZA_MS);
temporizadorLimpeza.unref();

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
    registo.tentativas += 1;
  } else {
    tentativas.set(chaveActual, { tentativas: 1, expiraEm: agora + env.LOGIN_WINDOW_MS });
  }

  next();
}

export function limparTentativas(req: Request): void {
  tentativas.delete(chave(req));
}

export function reiniciarTentativas(): void {
  tentativas.clear();
}
