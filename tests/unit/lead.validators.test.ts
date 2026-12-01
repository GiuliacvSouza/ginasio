import { describe, expect, it } from "vitest";
import {
  TENTATIVAS_CONTACO_MAXIMAS,
  TRANSICOES_LEAD
} from "../../src/types/lead.types";
import {
  atualizarLeadSchema,
  criarLeadSchema,
  registarTentativaSchema
} from "../../src/validators/lead.validators";

describe("validacao de lead", () => {
  it("aceita lead com email e cliente indicador", () => {
    expect(
      criarLeadSchema.safeParse({ email: "lead@example.test", indicadoPorId: 1 }).success
    ).toBe(true);
  });

  it("rejeita email invalido e identificador ausente", () => {
    expect(criarLeadSchema.safeParse({ email: "invalido", indicadoPorId: 1 }).success).toBe(false);
    expect(criarLeadSchema.safeParse({ email: "lead@example.test" }).success).toBe(false);
  });

  it("rejeita estado de lead invalido", () => {
    expect(atualizarLeadSchema.safeParse({ estado: "PAGO" }).success).toBe(false);
  });

  it("documenta transicoes progressivas e estados terminais", () => {
    expect(TRANSICOES_LEAD.NOVO).toEqual(["PENDENTE"]);
    expect(TRANSICOES_LEAD.PENDENTE).toContain("INSCRITO");
    expect(TRANSICOES_LEAD.SEM_RESPOSTA).toContain("PENDENTE");
    expect(TRANSICOES_LEAD.RECUSADO).toEqual([]);
    expect(TRANSICOES_LEAD.INSCRITO).toEqual([]);
  });

  it("limita tentativas de contacto a tres", () => {
    expect(TENTATIVAS_CONTACO_MAXIMAS).toBe(3);
  });

  it("nao aceita campos extras no registo de tentativa", () => {
    expect(registarTentativaSchema.safeParse({}).success).toBe(true);
    expect(registarTentativaSchema.safeParse({ resultado: "ok" }).success).toBe(false);
  });
});
