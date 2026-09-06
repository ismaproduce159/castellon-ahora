/**
 * Aplica las migraciones SQL de supabase/migrations/ en orden contra DATABASE_URL
 * (Session pooler de Supabase o Postgres local), registrando las aplicadas en
 * public.schema_migrations para no repetirlas. Sin Docker ni CLI.
 *   npm run db:apply
 */
import { readdirSync, readFileSync } from "node:fs";
import path from "node:path";
import { loadEnv } from "./lib/load-env";
loadEnv();

async function main() {
  const url = process.env.DATABASE_URL;
  if (!url) throw new Error("Configura DATABASE_URL (Supabase → Connect → Session pooler)");
  const postgres = (await import("postgres")).default;
  const sql = postgres(url, { ssl: url.includes("localhost") ? undefined : "require", max: 1, prepare: false });
  try {
    await sql`create table if not exists public.schema_migrations (name text primary key, applied_at timestamptz not null default now())`;
    await sql`alter table public.schema_migrations enable row level security`;
    const applied = new Set((await sql`select name from public.schema_migrations`).map((r) => r.name as string));
    const dir = path.join(process.cwd(), "supabase", "migrations");
    const files = readdirSync(dir).filter((f) => f.endsWith(".sql")).sort();
    for (const f of files) {
      if (applied.has(f)) {
        console.log(`[db] ${f}: ya aplicada`);
        continue;
      }
      const text = readFileSync(path.join(dir, f), "utf8");
      const started = Date.now();
      await sql.begin(async (tx) => {
        await tx.unsafe(text);
        await tx`insert into public.schema_migrations (name) values (${f})`;
      });
      console.log(`[db] ${f}: aplicada (${Date.now() - started} ms)`);
    }
    const [{ count }] = await sql`select count(*)::int as count from information_schema.tables where table_schema = 'public'`;
    console.log(`[db] tablas en public: ${count}`);
  } finally {
    await sql.end();
  }
}

main().catch((err) => {
  console.error("[db] error:", err instanceof Error ? err.message : err);
  process.exit(1);
});
