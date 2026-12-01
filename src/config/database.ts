import { Pool } from "pg";
import { env } from "./env";

export const pool = new Pool({
  connectionString: env.DATABASE_URL,
  ssl: env.DB_SSL ? { rejectUnauthorized: true } : undefined,
  max: 10,
  idleTimeoutMillis: 30000,
  connectionTimeoutMillis: 5000
});

pool.on("error", (erro) => {
  console.error(`[database] Ligacao descartada: ${erro.message}`);
});

export async function query<T>(
  texto: string,
  parametros: unknown[] = []
): Promise<T[]> {
  const resultado = await pool.query(texto, parametros);
  return resultado.rows as T[];
}

export async function verificarBaseDados(): Promise<{
  disponivel: boolean;
  latenciaMs: number;
}> {
  const inicio = performance.now();
  try {
    await pool.query("SELECT 1");
    return { disponivel: true, latenciaMs: Math.round(performance.now() - inicio) };
  } catch {
    return { disponivel: false, latenciaMs: Math.round(performance.now() - inicio) };
  }
}

export async function fecharBaseDados(): Promise<void> {
  await pool.end();
}
