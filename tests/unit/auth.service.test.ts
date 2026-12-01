import bcrypt from "bcrypt";
import { beforeEach, describe, expect, it, vi } from "vitest";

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
  });

  it("rejeita palavra-passe errada com 401", async () => {
    await expect(
      autenticar({ username: "mendix.user", password: "errada-errada-errada" })
    ).rejects.toMatchObject({ status: 401, code: "CREDENCIAIS_INVALIDAS" });
  });
});
