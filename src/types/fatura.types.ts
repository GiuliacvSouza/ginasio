export interface Fatura {
  id: number;
  cliente_id: number;
  vendus_documento_id: string | null;
  desconto_percentagem: number;
  emitida_em: string;
  simulada: boolean;
}

export interface FaturaResponse {
  id: number;
  clienteId: number;
  vendusDocumentoId: string | null;
  descontoPercentagem: number;
  emitidaEm: string;
  simulada: boolean;
}

export interface CriarFaturaRequest {
  clienteId: number;
  vendusDocumentoId?: string | null;
  descontoPercentagem: number;
  emitidaEm?: string;
}

export interface AtualizarFaturaRequest {
  descontoPercentagem?: number;
}
