import { env } from "../../config/env";
import { HttpError } from "../../utils/http-error";
import type {
  VendusCliente,
  VendusCriarClientePayload,
  VendusDocumento,
  VendusEstado
} from "./vendus.types";

export class VendusClient {
  private readonly baseUrl: string;
  private readonly apiKey: string;
  private readonly timeoutMs: number;
  private readonly mode: "mock" | "live";

  constructor(configuracao?: {
    baseUrl?: string;
    apiKey?: string;
    timeoutMs?: number;
    mode?: "mock" | "live";
  }) {
    this.baseUrl = (configuracao?.baseUrl ?? env.VENDUS_BASE_URL).replace(/\/$/, "");
    this.apiKey = configuracao?.apiKey ?? env.VENDUS_API_KEY;
    this.timeoutMs = configuracao?.timeoutMs ?? env.VENDUS_TIMEOUT_MS;
    this.mode = configuracao?.mode ?? env.VENDUS_MODE;
  }

  get estado(): VendusEstado {
    const url = new URL(this.baseUrl);
    return {
      mode: this.mode,
      configured: this.apiKey.length > 0 || this.mode === "mock",
      baseUrl: `${url.origin}${url.pathname}`,
      documentMode: env.VENDUS_DOCUMENT_MODE,
      fiscalOperationsEnabled: false
    };
  }

  async procurarClientePorNif(nif: string): Promise<VendusCliente[]> {
    if (this.mode === "mock") {
      return [];
    }
    return this.pedido<VendusCliente[]>(
      `/clients/?fiscal_id=${encodeURIComponent(nif)}&per_page=1`
    );
  }

  async criarCliente(payload: VendusCriarClientePayload, clienteLocalId: number): Promise<VendusCliente> {
    if (this.mode === "mock") {
      return {
        id: 3_000_000_000 + clienteLocalId,
        fiscal_id: payload.fiscal_id ?? null,
        name: payload.name,
        email: payload.email ?? null,
        external_reference: payload.external_reference ?? null,
        status: "active",
        date: new Date().toISOString()
      };
    }
    return this.pedido<VendusCliente>("/clients/", {
      method: "POST",
      body: JSON.stringify(payload)
    });
  }

  async obterDocumento(id: string): Promise<VendusDocumento> {
    if (this.mode === "mock") {
      return {
        id: id.startsWith("MOCK-") ? id : Number(id),
        number: `FT MOCK/${id}`,
        type: "FT",
        status: "N",
        external_reference: null,
        amount_gross: 0,
        date: new Date().toISOString()
      };
    }
    return this.pedido<VendusDocumento>(`/documents/${encodeURIComponent(id)}/`);
  }

  private async pedido<T>(caminho: string, opcoes?: { method?: string; body?: string }): Promise<T> {
    let resposta: Response;
    try {
      resposta = await fetch(`${this.baseUrl}${caminho}`, {
        method: opcoes?.method ?? "GET",
        headers: {
          Accept: "application/json",
          "Content-Type": "application/json",
          Authorization: `Bearer ${this.apiKey}`
        },
        body: opcoes?.body,
        signal: AbortSignal.timeout(this.timeoutMs)
      });
    } catch {
      throw new HttpError(502, "VENDUS_INDISPONIVEL", "Nao foi possivel contactar o Vendus");
    }

    if (!resposta.ok) {
      if (resposta.status === 401 || resposta.status === 403) {
        throw new HttpError(502, "VENDUS_AUTENTICACAO", "Credenciais Vendus invalidas");
      }
      if (resposta.status === 429) {
        throw new HttpError(502, "VENDUS_LIMITE", "Limite de pedidos Vendus excedido");
      }
      throw new HttpError(502, "VENDUS_ERRO", `Vendus respondeu com estado ${resposta.status}`);
    }

    try {
      return (await resposta.json()) as T;
    } catch {
      throw new HttpError(502, "VENDUS_RESPOSTA_INVALIDA", "Resposta JSON invalida do Vendus");
    }
  }
}
