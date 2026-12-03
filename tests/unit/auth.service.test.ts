import bcrypt from "bcrypt";
import jwt from "jsonwebtoken";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { env } from "../../src/config/env";

vi.mock("../../src/repositories/utilizador.repository", () => ({
  encontrarPorUsername: vi.fn(),
  encontrarPorId: vi.fn(),
  criar: vi.fn()
}));

import {
  encontrarPorUsername
} from "../../src/repositories/utilizador.repository";
import { autenticar, mapearUtilizador } from "../../src/services/auth.service";

const hash = bcrypt.hashSync("palavra-passe-longa", 10);

const utilizador = {
  id: 7,
  username: "mendix.user",
  perfil: "GESTOR" as const,
  versao_sessao: 0,
  password_hash: hash,
  criado_em: "2026-01-01T10:00:00.000Z"
};

describe("servico de autenticacao", () => {
  beforeEach(() => {
    vi.mocked(encontrarPorUsername).mockResolvedValue(utilizador);
  });

  it("nao expoe password_hash no DTO publico", () => {
    const publico = mapearUtilizador(utilizador);
    expect(publico).toEqual({
      id: 7,
      username: "mendix.user",
      perfil: "GESTOR",
      criadoEm: "2026-01-01T10:00:00.000Z"
    });
    expect(JSON.stringify(publico)).not.toContain("password_hash");
  });

  it("devolve sessao com token e utilizador publico", async () => {
    const sessao = await autenticar({
      username: "mendix.user",
      password: "palavra-passe-longa"
    });
    expect(sessao.tokenType).toBe("Bearer");
    expect(sessao.accessToken.split(".")).toHaveLength(3);
    expect(sessao.utilizador).not.toHaveProperty("password_hash");

    const payload = jwt.verify(sessao.accessToken, env.JWT_SECRET, {
      algorithms: ["HS256"],
      issuer: env.JWT_ISSUER,
      audience: env.JWT_AUDIENCE
    }) as { sub: number; username: string };
    expect(payload.sub).toBe(7);
    expect(payload.username).toBe("mendix.user");
  });

  it("rejeita palavra-passe errada com 401", async () => {
    await expect(
      autenticar({ username: "mendix.user", password: "errada-errada-errada" })
    ).rejects.toMatchObject({ status: 401, code: "CREDENCIAIS_INVALIDAS" });
  });
});
