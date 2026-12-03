import { afterEach, describe, expect, it, vi } from "vitest";
import { VendusClient } from "../../src/integrations/vendus/vendus.client";
import { VendusService } from "../../src/integrations/vendus/vendus.service";

afterEach(() => {
  vi.unstubAllGlobals();
});

describe("integracao Vendus em modo mock", () => {
  it("expoe estado sem credenciais e com operacoes fiscais desativadas", () => {
    const client = new VendusClient({ mode: "mock" });
    const estado = new VendusService(client).estado();
    expect(estado.mode).toBe("mock");
    expect(estado.configured).toBe(true);
    expect(estado.fiscalOperationsEnabled).toBe(false);
    expect(JSON.stringify(estado)).not.toContain("apiKey");
  });

  it("sincroniza cliente sem contactar a rede", async () => {
    const servico = new VendusService(new VendusClient({ mode: "mock" }));
    const resultado = await servico.sincronizarCliente({
      id: 42,
      nome: "Cliente Exemplo",
      nif: "123456789",
      email: "exemplo@teste.test",
      morada: null,
      vendusClienteId: null
    });
    expect(resultado).toEqual({ vendusClienteId: "3000000042", criado: true });
  });

  it("mantem identificador existente e nao cria duplicado", async () => {
    const servico = new VendusService(new VendusClient({ mode: "mock" }));
    const resultado = await servico.sincronizarCliente({
      id: 42,
      nome: "Cliente Exemplo",
      nif: "123456789",
      email: null,
      morada: null,
      vendusClienteId: "777"
    });
    expect(resultado).toEqual({ vendusClienteId: "777", criado: false });
  });

  it("exige NIF para sincronizar e bloqueia emissao fiscal", async () => {
    const servico = new VendusService(new VendusClient({ mode: "mock" }));
    await expect(
      servico.sincronizarCliente({
        id: 1,
        nome: "Sem NIF",
        nif: null,
        email: null,
        morada: null,
        vendusClienteId: null
      })
    ).rejects.toMatchObject({ status: 422 });
    await expect(servico.emitirDocumento()).rejects.toMatchObject({ status: 501 });
  });

  it("usa Bearer, timeout e mapeia erro de autenticacao para 502", async () => {
    const chamada = vi.fn().mockResolvedValue({
      ok: false,
      status: 401,
      json: async () => ({ message: "unauthorized" })
    });
    vi.stubGlobal("fetch", chamada);
    const client = new VendusClient({
      mode: "live",
      baseUrl: "https://www.vendus.pt/ws/v1.1/",
      apiKey: "chave-de-teste",
      timeoutMs: 1234
    });
    await expect(client.obterDocumento("123")).rejects.toMatchObject({
      status: 502,
      code: "VENDUS_AUTENTICACAO"
    });
    const [url, opcoes] = chamada.mock.calls[0];
    expect(url).toBe("https://www.vendus.pt/ws/v1.1/documents/123/");
    expect(opcoes.headers.Authorization).toBe("Bearer chave-de-teste");
    expect(opcoes.signal).toBeInstanceOf(AbortSignal);
  });

  it("bloqueia a consulta real no servico antes de aceder a rede", async () => {
    const cliente = new VendusClient({ mode: "live" });
    const obter = vi.spyOn(cliente, "obterDocumento");
    await expect(new VendusService(cliente).estadoDocumento("123")).rejects.toMatchObject({
      status: 501,
      code: "INTEGRACAO_PENDENTE"
    });
    expect(obter).not.toHaveBeenCalled();
  });
});
