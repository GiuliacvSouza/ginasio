import "dotenv/config";
import { readdir, readFile } from "node:fs/promises";
import { join } from "node:path";
import { Pool } from "pg";

const migrationsDirectory = join(process.cwd(), "database", "migrations");

async function main() {
  const pool = new Pool({
    connectionString: process.env.DATABASE_URL,
    ssl: process.env.DB_SSL === "true" ? { rejectUnauthorized: true } : undefined,
    max: 1
  });

  try {
    await pool.query(`
      CREATE TABLE IF NOT EXISTS public.schema_migrations (
        name varchar(255) PRIMARY KEY,
        applied_at timestamptz NOT NULL DEFAULT now()
      )
    `);

    const files = (await readdir(migrationsDirectory))
      .filter((file) => file.endsWith(".sql"))
      .sort();

    for (const file of files) {
      const applied = await pool.query("SELECT 1 FROM public.schema_migrations WHERE name = $1", [file]);
      if (applied.rowCount) {
        console.log(`[migrate] ja aplicada: ${file}`);
        continue;
      }

      const sql = await readFile(join(migrationsDirectory, file), "utf8");
      const client = await pool.connect();
      try {
        await client.query("BEGIN");
        await client.query(sql);
        await client.query("INSERT INTO public.schema_migrations (name) VALUES ($1)", [file]);
        await client.query("COMMIT");
        console.log(`[migrate] aplicada: ${file}`);
      } catch (error) {
        await client.query("ROLLBACK");
        throw error;
      } finally {
        client.release();
      }
    }
  } finally {
    await pool.end();
  }
}

main().catch((error) => {
  console.error(`[migrate] falhou: ${error instanceof Error ? error.message : "erro desconhecido"}`);
  process.exitCode = 1;
});
