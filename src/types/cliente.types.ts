export const ESTADOS_CLIENTE = ["NAO_PAGO", "PAGO", "CANCELADO"] as const;

export type EstadoCliente = (typeof ESTADOS_CLIENTE)[number];

export interface Cliente {
  id: number;
  nome: string;
  email: string | null;
  morada: string | null;
  nif: string | null;
  numero_cc: string | null;
  genero: string | null;
  estado: EstadoCliente;
  vendus_cliente_id: string | null;
  criado_em: string;
}

export interface CriarClienteRequest {
  nome: string;
  email?: string | null;
  morada?: string | null;
  nif?: string | null;
  numeroCc?: string | null;
  genero?: string | null;
  estado: EstadoCliente;
}

export interface AtualizarClienteRequest {
  nome?: string;
  email?: string | null;
  morada?: string | null;
  nif?: string | null;
  numeroCc?: string | null;
  genero?: string | null;
  estado?: EstadoCliente;
}

export interface ClienteResponse {
  id: number;
  nome: string;
  email: string | null;
  morada: string | null;
  nif: string | null;
  numeroCc: string | null;
  genero: string | null;
  estado: EstadoCliente;
  vendusClienteId: string | null;
  criadoEm: string;
}
