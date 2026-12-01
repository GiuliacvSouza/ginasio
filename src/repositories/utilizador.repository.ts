import { query } from "../config/database";
import type { Utilizador } from "../types/utilizador.types";

const COLUNAS = "id, username, password_hash, criado_em";

export async function encontrarPorUsername(username: string): Promise<Utilizador | null> {
  const linhas = await query<Utilizador>(
    `SELECT ${COLUNAS} FROM public.utilizador WHERE username = $1 LIMIT 1`,
    [username]
  );
  return linhas[0] ?? null;
}

export async function encontrarPorId(id: number): Promise<Utilizador | null> {
  const linhas = await query<Utilizador>(
    `SELECT ${COLUNAS} FROM public.utilizador WHERE id = $1 LIMIT 1`,
    [id]
  );
  return linhas[0] ?? null;
}

export async function criar(username: string, passwordHash: string): Promise<Utilizador> {
  const linhas = await query<Utilizador>(
    `INSERT INTO public.utilizador (username, password_hash)
     VALUES ($1, $2) RETURNING ${COLUNAS}`,
    [username, passwordHash]
  );
  return linhas[0];
}
