/**
 * Ejecuta sentencias SQL sueltas contra DATABASE_URL (diagnóstico/mantenimiento), mostrando filas y tiempo.
 *   npx tsx scripts/db-sql.ts "select 1" "select now()"
 */
import { loadEnv } from "./lib/load-env";
loadEnv();

async function main() {
  const url = process.env.DATABASE_URL;
  if (!url) throw new Error("Configura DATABASE_URL");
  const postgres = (await import("postgres")).default;
  const sql = postgres(url, { ssl: url.includes("localhost") ? undefined : "require", max: 1, prepare: false, idle_timeout: 5 });
  try {
    for (const stmt of process.argv.slice(2)) {
      const t = Date.now();
      const rows = await sql.unsafe(stmt);
      console.log(`${stmt.slice(0, 100)}\n  -> ${JSON.stringify(rows).slice(0, 600)} (${Date.now() - t} ms)`);
    }
  } finally {
    await sql.end();
  }
}
main().catch((e) => { console.error(e); process.exit(1); });
