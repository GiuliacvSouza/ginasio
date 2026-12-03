import bcrypt from "bcrypt";
import jwt from "jsonwebtoken";
import { env } from "../config/env";
import * as repositorio from "../repositories/utilizador.repository";
import type {
  AutenticarUtilizadorRequest,
  RegistarUtilizadorRequest,
  Sessao,
  Utilizador,
  UtilizadorPublico
} from "../types/utilizador.types";
import { HttpError } from "../utils/http-error";

const SALTOS = 12;

export function mapearUtilizador(utilizador: Utilizador): UtilizadorPublico {
  return {
    id: utilizador.id,
    username: utilizador.username,
    criadoEm: utilizador.criado_em
  };
}

export async function autenticar(dados: AutenticarUtilizadorRequest): Promise<Sessao> {
  const utilizador = await repositorio.encontrarPorUsername(dados.username);
  if (!utilizador) {
    throw new HttpError(401, "CREDENCIAIS_INVALIDAS", "Credenciais invalidas");
  }

  const correto = await bcrypt.compare(dados.password, utilizador.password_hash);
  if (!correto) {
    throw new HttpError(401, "CREDENCIAIS_INVALIDAS", "Credenciais invalidas");
  }

  const accessToken = jwt.sign(
    { sub: utilizador.id, username: utilizador.username },
    env.JWT_SECRET,
    {
      algorithm: "HS256",
      expiresIn: env.JWT_EXPIRES_IN_SEGUNDOS,
      issuer: env.JWT_ISSUER,
      audience: env.JWT_AUDIENCE
    }
  );

  return {
    accessToken,
    tokenType: "Bearer",
    expiresIn: env.JWT_EXPIRES_IN_SEGUNDOS,
    utilizador: mapearUtilizador(utilizador)
  };
}

export async function registar(dados: RegistarUtilizadorRequest): Promise<UtilizadorPublico> {
  const existente = await repositorio.encontrarPorUsername(dados.username);
  if (existente) {
    throw new HttpError(409, "UTILIZADOR_DUPLICADO", "Nome de utilizador ja existe");
  }
  const hash = await bcrypt.hash(dados.password, SALTOS);
  return mapearUtilizador(await repositorio.criar(dados.username, hash));
}

export async function obterPorId(id: number): Promise<UtilizadorPublico> {
  const utilizador = await repositorio.encontrarPorId(id);
  if (!utilizador) {
    throw new HttpError(401, "UNAUTHENTICATED", "Utilizador inexistente");
  }
  return mapearUtilizador(utilizador);
}
