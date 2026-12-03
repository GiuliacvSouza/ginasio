export interface VendusCliente {
  id: number;
  fiscal_id: string | null;
  name: string;
  email: string | null;
  external_reference: string | null;
  status: string;
  date: string;
}

export interface VendusDocumento {
  id: number | string;
  number: string;
  type: string;
  status: string;
  external_reference: string | null;
  amount_gross: number;
  date: string;
}

export interface VendusCriarClientePayload {
  name: string;
  fiscal_id?: string;
  email?: string;
  address?: string;
  external_reference?: string;
  country?: string;
}

export interface VendusEstado {
  mode: "mock" | "live";
  configured: boolean;
  baseUrl: string;
  documentMode: "tests" | "normal";
  fiscalOperationsEnabled: boolean;
}

export interface VendusResultadoCliente {
  vendusClienteId: string;
  criado: boolean;
}
