import { describe, expect, it } from "vitest";
import {
  atualizarFaturaSchema,
  criarFaturaSchema
} from "../../src/validators/fatura.validators";

describe("validacao de fatura", () => {
  const base = {
    clienteId: 1,
    vendusDocumentoId: "12345",
    descontoPercentagem: 10
  };

  it("aceita desconto nos limites 0 e 100", () => {
    expect(criarFaturaSchema.safeParse({ ...base, descontoPercentagem: 0 }).success).toBe(true);
    expect(criarFaturaSchema.safeParse({ ...base, descontoPercentagem: 100 }).success).toBe(true);
  });

  it("rejeita desconto negativo e acima de 100", () => {
    expect(criarFaturaSchema.safeParse({ ...base, descontoPercentagem: -0.01 }).success).toBe(false);
    expect(criarFaturaSchema.safeParse({ ...base, descontoPercentagem: 100.01 }).success).toBe(false);
    expect(atualizarFaturaSchema.safeParse({ descontoPercentagem: 101 }).success).toBe(false);
  });

  it("exige cliente existente no payload", () => {
    expect(criarFaturaSchema.safeParse({ descontoPercentagem: 5 }).success).toBe(false);
  });
});
