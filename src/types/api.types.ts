export interface Pagination {
  page: number;
  pageSize: number;
  total: number;
  totalPages: number;
}

export interface ListaPaginada<T> {
  data: T[];
  pagination: Pagination;
}

export interface ErroDetalhe {
  field?: string;
  message: string;
  code?: string;
}

export interface ErroApi {
  code: string;
  message: string;
  details?: ErroDetalhe[] | { faturas: number; leads: number };
  requestId?: string;
}

export interface ErroResponse {
  error: ErroApi;
}

export interface HealthResponse {
  status: "ok";
  uptimeSeconds: number;
  timestamp: string;
  version: string;
  revision?: string;
}

export interface HealthDatabaseResponse {
  status: "ok" | "error";
  database: "connected" | "unavailable";
  latencyMs?: number;
}
