import "dotenv/config";
import { readdir, readFile } from "node:fs/promises";
import { join } from "node:path";
import { Pool } from "pg";

const migrationsDirectory = join(process.cwd(), "database", "migrations");

async function main() {
  const connectionString = process.env.MIGRATION_DATABASE_URL || process.env.DATABASE_URL;
  if (!connectionString) {
    throw new Error("Defina MIGRATION_DATABASE_URL ou DATABASE_URL");
  }
  if (new URL(connectionString).hostname.split(".")[0].endsWith("-pooler")) {
    throw new Error("Use uma ligacao direta em MIGRATION_DATABASE_URL para o lock de sessao");
  }
  const pool = new Pool({
    connectionString,
    ssl: process.env.DB_SSL === "true" ? { rejectUnauthorized: true } : undefined,
    max: 1,
    connectionTimeoutMillis: 10000
  });

  let client;
  try {
    client = await pool.connect();
    await client.query("SET lock_timeout = '30s'");
    await client.query("SELECT pg_advisory_lock(hashtext($1)::bigint)", ["api_clientes_migrations"]);
    await client.query(`
      CREATE TABLE IF NOT EXISTS public.schema_migrations (
        name varchar(255) PRIMARY KEY,
        applied_at timestamptz NOT NULL DEFAULT now()
      )
    `);

    const files = (await readdir(migrationsDirectory))
      .filter((file) => file.endsWith(".sql"))
      .sort();

    for (const file of files) {
      const applied = await client.query("SELECT 1 FROM public.schema_migrations WHERE name = $1", [file]);
      if (applied.rowCount) {
        console.log(`[migrate] ja aplicada: ${file}`);
        continue;
      }

      const sql = await readFile(join(migrationsDirectory, file), "utf8");
      try {
        await client.query("BEGIN");
        await client.query(sql);
        await client.query("INSERT INTO public.schema_migrations (name) VALUES ($1)", [file]);
        await client.query("COMMIT");
        console.log(`[migrate] aplicada: ${file}`);
      } catch (error) {
        await client.query("ROLLBACK");
        throw error;
      }
    }
  } finally {
    if (client) {
      client.release(true);
    }
    await pool.end();
  }
}

main().catch((error) => {
  console.error(`[migrate] falhou: ${error instanceof Error ? error.message : "erro desconhecido"}`);
  process.exitCode = 1;
});
