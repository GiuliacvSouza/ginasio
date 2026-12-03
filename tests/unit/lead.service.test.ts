import { beforeEach, describe, expect, it, vi } from "vitest";
import * as clienteRepositorio from "../../src/repositories/cliente.repository";
import * as repositorio from "../../src/repositories/lead.repository";
import {
  atualizarEstadoLead,
  criarLead,
  registarTentativaContacto
} from "../../src/services/lead.service";
import type { Lead } from "../../src/types/lead.types";

vi.mock("../../src/repositories/lead.repository");
vi.mock("../../src/repositories/cliente.repository");

const leadBase: Lead = {
  id: 1,
  email: "lead@example.test",
  indicado_por_id: 2,
  indicado_em: "2026-01-01T00:00:00.000Z",
  estado: "NOVO",
  tentativas_contacto: 0,
  data_ultimo_contacto: null
};

describe("servico de leads", () => {
  beforeEach(() => {
    vi.resetAllMocks();
  });

  it("normaliza o email ao criar o lead", async () => {
    vi.mocked(clienteRepositorio.encontrarPorId).mockResolvedValue({ id: 2 } as never);
    vi.mocked(repositorio.criar).mockResolvedValue({
      ...leadBase,
      email: "potencial@example.test"
    });

    await criarLead({ email: " Potencial@Example.Test ", indicadoPorId: 2 });

    expect(repositorio.criar).toHaveBeenCalledWith({
      email: "potencial@example.test",
      indicadoPorId: 2
    });
  });

  it("rejeita email de lead duplicado ignorando maiusculas", async () => {
    vi.mocked(clienteRepositorio.encontrarPorId).mockResolvedValue({ id: 2 } as never);
    vi.mocked(repositorio.encontrarPorEmail).mockResolvedValue(leadBase);

    await expect(
      criarLead({ email: "LEAD@example.test", indicadoPorId: 2 })
    ).rejects.toMatchObject({ status: 409, code: "LEAD_EMAIL_DUPLICADO" });
    expect(repositorio.encontrarPorEmail).toHaveBeenCalledWith("lead@example.test");
    expect(repositorio.criar).not.toHaveBeenCalled();
  });

  it("rejeita cliente indicador inexistente", async () => {
    vi.mocked(clienteRepositorio.encontrarPorId).mockResolvedValue(null);

    await expect(
      criarLead({ email: "lead@example.test", indicadoPorId: 99 })
    ).rejects.toMatchObject({ status: 404, code: "CLIENTE_NAO_ENCONTRADO" });
  });

  it("permite transicao NOVO para PENDENTE", async () => {
    vi.mocked(repositorio.encontrarPorId).mockResolvedValue(leadBase);
    vi.mocked(repositorio.atualizarEstado).mockResolvedValue({
      ...leadBase,
      estado: "PENDENTE"
    });

    await expect(atualizarEstadoLead(1, "PENDENTE")).resolves.toMatchObject({
      estado: "PENDENTE"
    });
  });

  it("bloqueia transicao invalida sem atualizar", async () => {
    vi.mocked(repositorio.encontrarPorId).mockResolvedValue(leadBase);

    await expect(atualizarEstadoLead(1, "INSCRITO")).rejects.toMatchObject({
      status: 409,
      code: "TRANSICAO_INVALIDA"
    });
    expect(repositorio.atualizarEstado).not.toHaveBeenCalled();
  });

  it("devolve conflito se outra operacao mudou o estado entretanto", async () => {
    vi.mocked(repositorio.encontrarPorId)
      .mockResolvedValueOnce({ ...leadBase, estado: "PENDENTE" })
      .mockResolvedValueOnce({ ...leadBase, estado: "RECUSADO" });
    vi.mocked(repositorio.atualizarEstado).mockResolvedValue(null);

    await expect(atualizarEstadoLead(1, "INSCRITO")).rejects.toMatchObject({
      status: 409, code: "TRANSICAO_INVALIDA"
    });
    expect(repositorio.atualizarEstado).toHaveBeenCalledWith(1, "INSCRITO", "PENDENTE");
  });

  it("devolve limite atingido quando o lead ja tem tres tentativas", async () => {
    vi.mocked(repositorio.registarTentativa).mockResolvedValue(null);
    vi.mocked(repositorio.encontrarPorId).mockResolvedValue({
      ...leadBase,
      tentativas_contacto: 3
    });

    await expect(registarTentativaContacto(1)).rejects.toMatchObject({
      status: 409,
      code: "LIMITE_TENTATIVAS"
    });
  });

  it("assinala limite atingido na terceira tentativa", async () => {
    vi.mocked(repositorio.registarTentativa).mockResolvedValue({
      ...leadBase,
      tentativas_contacto: 3
    });

    await expect(registarTentativaContacto(1)).resolves.toEqual({
      leadId: 1,
      tentativasContacto: 3,
      limiteAtingido: true
    });
  });
});
