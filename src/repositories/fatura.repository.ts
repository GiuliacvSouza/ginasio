import { query } from "../config/database";
import type { Fatura } from "../types/fatura.types";

const COLUNAS = "id, cliente_id, vendus_documento_id, desconto_percentagem, emitida_em, simulada";

export interface OpcoesListagemFaturas {
  page: number;
  pageSize: number;
  clienteId?: number;
}

export async function listar(
  opcoes: OpcoesListagemFaturas
): Promise<{ linhas: Fatura[]; total: number }> {
  const condicoes: string[] = [];
  const parametros: unknown[] = [];

  if (opcoes.clienteId !== undefined) {
    parametros.push(opcoes.clienteId);
    condicoes.push(`cliente_id = $${parametros.length}`);
  }

  const where = condicoes.length > 0 ? `WHERE ${condicoes.join(" AND ")}` : "";
  const offset = (opcoes.page - 1) * opcoes.pageSize;
  parametros.push(opcoes.pageSize, offset);

  const linhas = await query<Fatura>(
    `SELECT ${COLUNAS} FROM public.fatura ${where}
     ORDER BY id ASC LIMIT $${parametros.length - 1} OFFSET $${parametros.length}`,
    parametros
  );

  const contagem = await query<{ total: string }>(
    `SELECT COUNT(*)::text AS total FROM public.fatura ${where}`,
    parametros.slice(0, -2)
  );

  return { linhas, total: Number(contagem[0]?.total ?? 0) };
}

export async function encontrarPorId(id: number): Promise<Fatura | null> {
  const linhas = await query<Fatura>(
    `SELECT ${COLUNAS} FROM public.fatura WHERE id = $1 LIMIT 1`,
    [id]
  );
  return linhas[0] ?? null;
}

export async function encontrarSimuladaPorDocumento(id: string): Promise<Fatura | null> {
  const [linha] = await query<Fatura>(
    `SELECT ${COLUNAS} FROM public.fatura WHERE vendus_documento_id = $1 AND simulada`, [id]
  );
  return linha ?? null;
}

export async function criarSimulada(clienteId: number, documentoId: string, desconto: number): Promise<Fatura | null> {
  const [linha] = await query<Fatura>(
    `INSERT INTO public.fatura (cliente_id, vendus_documento_id, desconto_percentagem, simulada)
     VALUES ($1, $2, $3, true) ON CONFLICT (vendus_documento_id) DO NOTHING RETURNING ${COLUNAS}`,
    [clienteId, documentoId, desconto]
  );
  return linha ?? null;
}

export async function criar(dados: {
  clienteId: number;
  vendusDocumentoId?: string | null;
  descontoPercentagem: number;
  emitidaEm?: string;
}): Promise<Fatura> {
  const linhas = await query<Fatura>(
    `INSERT INTO public.fatura
       (cliente_id, vendus_documento_id, desconto_percentagem, emitida_em)
     VALUES ($1, $2, $3, COALESCE($4::timestamptz, now()))
     RETURNING ${COLUNAS}`,
    [
      dados.clienteId,
      dados.vendusDocumentoId ?? null,
      dados.descontoPercentagem,
      dados.emitidaEm ?? null
    ]
  );
  return linhas[0];
}

export async function atualizarDesconto(
  id: number,
  descontoPercentagem: number
): Promise<Fatura | null> {
  const linhas = await query<Fatura>(
    `UPDATE public.fatura SET desconto_percentagem = $2 WHERE id = $1 AND NOT simulada RETURNING ${COLUNAS}`,
    [id, descontoPercentagem]
  );
  return linhas[0] ?? null;
}
