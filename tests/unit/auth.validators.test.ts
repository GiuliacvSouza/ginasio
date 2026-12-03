import { describe, expect, it } from "vitest";
import { autenticarSchema } from "../../src/validators/auth.validators";

describe("validacao de autenticacao", () => {
  it("aceita palavra-passe ate 72 bytes", () => {
    expect(
      autenticarSchema.safeParse({ username: "mendix.user", password: "a".repeat(72) }).success
    ).toBe(true);
  });

  it("rejeita palavra-passe acima de 72 bytes", () => {
    expect(
      autenticarSchema.safeParse({ username: "mendix.user", password: "a".repeat(73) }).success
    ).toBe(false);
  });

  it("rejeita palavra-passe curta e campos extras", () => {
    expect(
      autenticarSchema.safeParse({ username: "mendix.user", password: "curta" }).success
    ).toBe(false);
    expect(
      autenticarSchema.safeParse({
        username: "mendix.user",
        password: "palavra-passe-longa",
        admin: true
      }).success
    ).toBe(false);
  });
});
