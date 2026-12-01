import { describe, expect, it } from "vitest";
import {
  atualizarClienteSchema,
  criarClienteSchema,
  listarClientesQuerySchema
} from "../../src/validators/cliente.validators";

const clienteValido = {
  nome: "Ana Silva",
  email: "ana.silva@example.test",
  nif: "123456789",
  estado: "NAO_PAGO"
} as const;

describe("validacao de cliente", () => {
  it("aceita um cliente valido com campos obrigatorios", () => {
    const resultado = criarClienteSchema.safeParse(clienteValido);
    expect(resultado.success).toBe(true);
  });

  it("rejeita nome vazio", () => {
    const resultado = criarClienteSchema.safeParse({ ...clienteValido, nome: "  " });
    expect(resultado.success).toBe(false);
  });

  it("rejeita NIF com menos de 9 digitos", () => {
    const resultado = criarClienteSchema.safeParse({ ...clienteValido, nif: "12345678" });
    expect(resultado.success).toBe(false);
  });

  it("rejeita NIF com letras", () => {
    const resultado = criarClienteSchema.safeParse({ ...clienteValido, nif: "12345678A" });
    expect(resultado.success).toBe(false);
  });

  it("rejeita estado invalido", () => {
    const resultado = criarClienteSchema.safeParse({ ...clienteValido, estado: "PENDENTE" });
    expect(resultado.success).toBe(false);
  });

  it("rejeita email invalido", () => {
    const resultado = criarClienteSchema.safeParse({ ...clienteValido, email: "nao-email" });
    expect(resultado.success).toBe(false);
  });

  it("rejeita campos desconhecidos", () => {
    const resultado = criarClienteSchema.safeParse({ ...clienteValido, outroCampo: 1 });
    expect(resultado.success).toBe(false);
  });

  it("exige pelo menos um campo na atualizacao", () => {
    expect(atualizarClienteSchema.safeParse({}).success).toBe(false);
    expect(atualizarClienteSchema.safeParse({ estado: "PAGO" }).success).toBe(true);
  });

  it("limita o tamanho da pagina a 100 registos", () => {
    expect(listarClientesQuerySchema.safeParse({ pageSize: 101 }).success).toBe(false);
    expect(listarClientesQuerySchema.safeParse({ page: "2", pageSize: "10" }).success).toBe(true);
  });
});
