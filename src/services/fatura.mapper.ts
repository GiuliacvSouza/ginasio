import type { Fatura, FaturaResponse } from "../types/fatura.types";

export function mapearFatura(fatura: Fatura): FaturaResponse {
  return {
    id: fatura.id,
    clienteId: fatura.cliente_id,
    vendusDocumentoId: fatura.vendus_documento_id,
    descontoPercentagem: Number(fatura.desconto_percentagem),
    emitidaEm: fatura.emitida_em,
    simulada: fatura.simulada
  };
}
