import { pool, query } from "../config/database";
import type { EstadoLead, Lead } from "../types/lead.types";

const COLUNAS =
  "id, email, indicado_por_id, indicado_em, estado, tentativas_contacto, data_ultimo_contacto";

export interface OpcoesListagemLeads {
  page: number;
  pageSize: number;
  estado?: EstadoLead;
  indicadoPorId?: number;
}

export async function listar(
  opcoes: OpcoesListagemLeads
): Promise<{ linhas: Lead[]; total: number }> {
  const condicoes: string[] = [];
  const parametros: unknown[] = [];

  if (opcoes.estado !== undefined) {
    parametros.push(opcoes.estado);
    condicoes.push(`estado = $${parametros.length}`);
  }
  if (opcoes.indicadoPorId !== undefined) {
    parametros.push(opcoes.indicadoPorId);
    condicoes.push(`indicado_por_id = $${parametros.length}`);
  }

  const where = condicoes.length > 0 ? `WHERE ${condicoes.join(" AND ")}` : "";
  const offset = (opcoes.page - 1) * opcoes.pageSize;
  parametros.push(opcoes.pageSize, offset);

  const linhas = await query<Lead>(
    `SELECT ${COLUNAS} FROM public.lead ${where}
     ORDER BY id ASC LIMIT $${parametros.length - 1} OFFSET $${parametros.length}`,
    parametros
  );

  const contagem = await query<{ total: string }>(
    `SELECT COUNT(*)::text AS total FROM public.lead ${where}`,
    parametros.slice(0, -2)
  );

  return { linhas, total: Number(contagem[0]?.total ?? 0) };
}

export async function encontrarPorId(id: number): Promise<Lead | null> {
  const linhas = await query<Lead>(
    `SELECT ${COLUNAS} FROM public.lead WHERE id = $1 LIMIT 1`,
    [id]
  );
  return linhas[0] ?? null;
}

export async function encontrarPorEmail(email: string): Promise<Lead | null> {
  const linhas = await query<Lead>(
    `SELECT ${COLUNAS} FROM public.lead WHERE lower(email) = lower($1) LIMIT 1`,
    [email]
  );
  return linhas[0] ?? null;
}

export async function criar(dados: {
  email: string;
  indicadoPorId: number;
}): Promise<Lead> {
  const linhas = await query<Lead>(
    `INSERT INTO public.lead (email, indicado_por_id)
     VALUES ($1, $2)
     RETURNING ${COLUNAS}`,
    [dados.email, dados.indicadoPorId]
  );
  return linhas[0];
}

export async function atualizarEstado(
  id: number,
  estado: EstadoLead,
  estadoAnterior: EstadoLead
): Promise<Lead | null> {
  const linhas = await query<Lead>(
    `UPDATE public.lead SET estado = $2 WHERE id = $1 AND estado = $3 RETURNING ${COLUNAS}`,
    [id, estado, estadoAnterior]
  );
  return linhas[0] ?? null;
}

export async function registarTentativa(id: number): Promise<Lead | null> {
  const linhas = await query<Lead>(
    `UPDATE public.lead
     SET tentativas_contacto = tentativas_contacto + 1,
         data_ultimo_contacto = now()
     WHERE id = $1 AND tentativas_contacto < 3
     RETURNING ${COLUNAS}`,
    [id]
  );
  return linhas[0] ?? null;
}

export interface LeadContactoPendente extends Lead {
  indicado_por_nome: string;
}

const CONTACTO_ELEGIVEL = `
  l.estado IN ('NOVO', 'PENDENTE', 'SEM_RESPOSTA')
  AND l.tentativas_contacto < 3
  AND (
    l.data_ultimo_contacto IS NULL
    OR l.data_ultimo_contacto <= now() - INTERVAL '72 hours'
  )`;

export async function listarContactosPendentes(
  limite: number
): Promise<{ id: number }[]> {
  return query<{ id: number }>(
    `SELECT l.id FROM public.lead l
     WHERE ${CONTACTO_ELEGIVEL}
     ORDER BY COALESCE(l.data_ultimo_contacto, l.indicado_em) ASC, l.id ASC
     LIMIT $1`,
    [limite]
  );
}

export async function enviarLembretePendente(
  id: number,
  enviar: (lead: LeadContactoPendente) => Promise<void>
): Promise<boolean> {
  const client = await pool.connect();
  let erroRollback: Error | undefined;
  try {
    await client.query("BEGIN");
    const { rows: [lead] } = await client.query<LeadContactoPendente>(
      `SELECT l.*, c.nome AS indicado_por_nome
       FROM public.lead l JOIN public.cliente c ON c.id = l.indicado_por_id
       WHERE l.id = $1 AND ${CONTACTO_ELEGIVEL}
       FOR UPDATE OF l SKIP LOCKED`,
      [id]
    );
    if (lead) {
      await enviar(lead);
      await client.query(
        `UPDATE public.lead
         SET tentativas_contacto = tentativas_contacto + 1,
             data_ultimo_contacto = clock_timestamp(),
             estado = CASE WHEN estado = 'NOVO' THEN 'PENDENTE' ELSE estado END
         WHERE id = $1`,
        [id]
      );
    }
    await client.query("COMMIT");
    return Boolean(lead);
  } catch (erro) {
    try {
      await client.query("ROLLBACK");
    } catch (falha) {
      erroRollback = falha as Error;
    }
    throw erro;
  } finally {
    client.release(erroRollback);
  }
}

export async function eliminar(id: number): Promise<boolean> {
  const linhas = await query<{ id: number }>(
    "DELETE FROM public.lead WHERE id = $1 RETURNING id",
    [id]
  );
  return linhas.length > 0;
}
