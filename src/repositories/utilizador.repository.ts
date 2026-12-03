import type { PoolClient } from "pg";
import { pool, query } from "../config/database";
import type { Perfil, RegistoUtilizador, Utilizador } from "../types/utilizador.types";
import { HttpError } from "../utils/http-error";

const COLUNAS = "id, username, criado_em, perfil, versao_sessao";
const INSERIR = `INSERT INTO public.utilizador (username, password_hash, perfil)
                 VALUES ($1, $2, $3) RETURNING ${COLUNAS}`;

export async function encontrarPorUsername(username: string): Promise<Utilizador | null> {
  const linhas = await query<Utilizador>(
    `SELECT ${COLUNAS}, password_hash FROM public.utilizador WHERE username = $1`, [username]
  );
  return linhas[0] ?? null;
}

export async function encontrarPorId(id: number): Promise<RegistoUtilizador | null> {
  const linhas = await query<RegistoUtilizador>(
    `SELECT ${COLUNAS} FROM public.utilizador WHERE id = $1`, [id]
  );
  return linhas[0] ?? null;
}

export async function criar(username: string, passwordHash: string, perfil: Perfil): Promise<RegistoUtilizador> {
  const linhas = await query<RegistoUtilizador>(INSERIR, [username, passwordHash, perfil]);
  return linhas[0];
}

export async function listar(page: number, pageSize: number): Promise<{ linhas: RegistoUtilizador[]; total: number }> {
  const linhas = await query<RegistoUtilizador>(
    `SELECT ${COLUNAS} FROM public.utilizador ORDER BY id LIMIT $1 OFFSET $2`,
    [pageSize, (page - 1) * pageSize]
  );
  const [{ total }] = await query<{ total: string }>("SELECT COUNT(*) AS total FROM public.utilizador");
  return { linhas, total: Number(total) };
}

// Serializa bootstrap, eliminação e alterações de perfil entre instâncias.
async function gerirAdministradores<T>(operacao: (client: PoolClient) => Promise<T>): Promise<T> {
  const client = await pool.connect();
  let descartar = false;
  try {
    await client.query("BEGIN");
    await client.query("SELECT pg_advisory_xact_lock(hashtext($1)::bigint)", ["api_clientes_admin"]);
    const resultado = await operacao(client);
    await client.query("COMMIT");
    return resultado;
  } catch (erro) {
    await client.query("ROLLBACK").catch(() => { descartar = true; });
    throw erro;
  } finally {
    client.release(descartar);
  }
}

export function inicializarAdmin(username: string, passwordHash: string): Promise<RegistoUtilizador> {
  return gerirAdministradores(async (client) => {
    const admins = await client.query("SELECT 1 FROM public.utilizador WHERE perfil = 'ADMIN' LIMIT 1");
    if (admins.rowCount) {
      throw new HttpError(409, "BOOTSTRAP_CONCLUIDO", "A inicializacao de administrador ja foi concluida");
    }
    const { rows } = await client.query<RegistoUtilizador>(INSERIR, [username, passwordHash, "ADMIN"]);
    return rows[0];
  });
}

async function garantirOutroAdmin(client: PoolClient, id: number): Promise<void> {
  const admins = await client.query("SELECT 1 FROM public.utilizador WHERE perfil = 'ADMIN' AND id <> $1 LIMIT 1", [id]);
  if (!admins.rowCount) {
    throw new HttpError(409, "ULTIMO_ADMIN", "A API deve conservar pelo menos um administrador");
  }
}

export function atualizar(id: number, dados: {
  username?: string;
  passwordHash?: string;
  perfil?: Perfil;
}): Promise<RegistoUtilizador | null> {
  return gerirAdministradores(async (client) => {
    const { rows: [anterior] } = await client.query<RegistoUtilizador>(
      `SELECT ${COLUNAS} FROM public.utilizador WHERE id = $1 FOR UPDATE`, [id]
    );
    if (!anterior) return null;
    if (anterior.perfil === "ADMIN" && dados.perfil && dados.perfil !== "ADMIN") {
      await garantirOutroAdmin(client, id);
    }
    const { rows: [atualizado] } = await client.query<RegistoUtilizador>(
      `UPDATE public.utilizador
       SET username = COALESCE($2, username), password_hash = COALESCE($3, password_hash),
           perfil = COALESCE($4, perfil),
           versao_sessao = versao_sessao + CASE WHEN $3 IS NOT NULL OR perfil IS DISTINCT FROM COALESCE($4, perfil) THEN 1 ELSE 0 END
       WHERE id = $1 RETURNING ${COLUNAS}`,
      [id, dados.username ?? null, dados.passwordHash ?? null, dados.perfil ?? null]
    );
    return atualizado;
  });
}

export function eliminar(id: number): Promise<boolean> {
  return gerirAdministradores(async (client) => {
    const { rows: [conta] } = await client.query<RegistoUtilizador>(
      `SELECT ${COLUNAS} FROM public.utilizador WHERE id = $1 FOR UPDATE`, [id]
    );
    if (!conta) return false;
    if (conta.perfil === "ADMIN") await garantirOutroAdmin(client, id);
    await client.query("DELETE FROM public.utilizador WHERE id = $1", [id]);
    return true;
  });
}

export async function revogarSessoes(id: number, versao: number): Promise<void> {
  await query("UPDATE public.utilizador SET versao_sessao = versao_sessao + 1 WHERE id = $1 AND versao_sessao = $2", [id, versao]);
}
