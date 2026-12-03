import bcrypt from "bcrypt";
import { createHash, timingSafeEqual } from "node:crypto";
import jwt from "jsonwebtoken";
import { env } from "../config/env";
import * as repositorio from "../repositories/utilizador.repository";
import type {
  AutenticarUtilizadorRequest,
  AtualizarUtilizadorRequest,
  RegistarUtilizadorRequest,
  Sessao,
  RegistoUtilizador,
  UtilizadorPublico
} from "../types/utilizador.types";
import { HttpError } from "../utils/http-error";

const SALTOS = 12;
const HASH_FICTICIO = "$2b$12$EpAdkYPim./VztkycXPN1.Vt6vy.hPax0EbAqo71lWvIEB6mxNB5e";

export function mapearUtilizador(utilizador: RegistoUtilizador): UtilizadorPublico {
  return {
    id: utilizador.id,
    username: utilizador.username,
    criadoEm: utilizador.criado_em,
    perfil: utilizador.perfil
  };
}

export async function autenticar(dados: AutenticarUtilizadorRequest): Promise<Sessao> {
  const utilizador = await repositorio.encontrarPorUsername(dados.username);
  const correto = await bcrypt.compare(dados.password, utilizador?.password_hash ?? HASH_FICTICIO);
  if (!utilizador || !correto) {
    throw new HttpError(401, "CREDENCIAIS_INVALIDAS", "Credenciais invalidas");
  }

  const accessToken = jwt.sign(
    { sub: utilizador.id, username: utilizador.username, versaoSessao: utilizador.versao_sessao },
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
  const hash = await bcrypt.hash(dados.password, SALTOS);
  return mapearUtilizador(await repositorio.criar(dados.username, hash, dados.perfil ?? "VISUALIZADOR"));
}

export function validarSegredoBootstrap(authorization: string | undefined): void {
  if (!env.ADMIN_BOOTSTRAP_SECRET) {
    throw new HttpError(409, "BOOTSTRAP_DESATIVADO", "Inicializacao de administrador desativada");
  }
  const segredo = /^Bootstrap ([A-Za-z0-9_-]{32,128})$/i.exec(authorization ?? "")?.[1] ?? "";
  const digerir = (valor: string) => createHash("sha256").update(valor).digest();
  if (!timingSafeEqual(digerir(segredo), digerir(env.ADMIN_BOOTSTRAP_SECRET))) {
    throw new HttpError(401, "BOOTSTRAP_NAO_AUTORIZADO", "Segredo de inicializacao invalido");
  }
}

export async function inicializarAdmin(dados: AutenticarUtilizadorRequest): Promise<UtilizadorPublico> {
  const hash = await bcrypt.hash(dados.password, SALTOS);
  return mapearUtilizador(await repositorio.inicializarAdmin(dados.username, hash));
}

export async function atualizarUtilizador(id: number, dados: AtualizarUtilizadorRequest): Promise<UtilizadorPublico> {
  const atualizado = await repositorio.atualizar(id, {
    username: dados.username,
    perfil: dados.perfil,
    passwordHash: dados.password === undefined ? undefined : await bcrypt.hash(dados.password, SALTOS)
  });
  if (!atualizado) throw new HttpError(404, "UTILIZADOR_NAO_ENCONTRADO", "Utilizador nao encontrado");
  return mapearUtilizador(atualizado);
}
