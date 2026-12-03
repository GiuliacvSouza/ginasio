import { beforeEach, describe, expect, it, vi } from "vitest";
import * as clienteRepositorio from "../../src/repositories/cliente.repository";
import * as repositorio from "../../src/repositories/fatura.repository";
import { criarFatura } from "../../src/services/fatura.service";

vi.mock("../../src/repositories/fatura.repository");
vi.mock("../../src/repositories/cliente.repository");

describe("servico de faturas", () => {
  beforeEach(() => {
    vi.resetAllMocks();
  });

  it("rejeita fatura para cliente inexistente", async () => {
    vi.mocked(clienteRepositorio.encontrarPorId).mockResolvedValue(null);

    await expect(
      criarFatura({ clienteId: 99, descontoPercentagem: 5 })
    ).rejects.toMatchObject({ status: 404, code: "CLIENTE_NAO_ENCONTRADO" });
  });

  it("converte o desconto numerico devolvido pelo PostgreSQL", async () => {
    vi.mocked(clienteRepositorio.encontrarPorId).mockResolvedValue({ id: 1 } as never);
    vi.mocked(repositorio.criar).mockResolvedValue({
      id: 2,
      cliente_id: 1,
      vendus_documento_id: null,
      simulada: false,
      desconto_percentagem: "12.50" as unknown as number,
      emitida_em: "2026-01-01T00:00:00.000Z"
    });

    await expect(
      criarFatura({ clienteId: 1, descontoPercentagem: 12.5 })
    ).resolves.toMatchObject({ descontoPercentagem: 12.5 });
  });
});
