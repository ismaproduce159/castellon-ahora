/**
 * Sincronización de fuentes desde la línea de comandos.
 *   npm run sync -- all | events | tourism | news | transport | gtfs | weather | <source_id>
 * Con SUPABASE_SERVICE_ROLE_KEY escribe en Supabase; sin ella usa el almacén en memoria (útil para probar parsers).
 */
import { loadEnv } from "./lib/load-env";
loadEnv();

async function main() {
  const target = process.argv[2] ?? "all";
  const { MemorySink } = await import("../src/lib/sources/memory-sink");
  const { SupabaseSink } = await import("../src/lib/sources/supabase-sink");
  const { createAdapter, SYNC_GROUPS } = await import("../src/lib/sources/registry");
  const { runAdapter } = await import("../src/lib/sources/run");
  const { createClient } = await import("@supabase/supabase-js");

  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY;
  const { serverClientOptions } = await import("../src/lib/supabase/node-options");
  const sink = url && key ? new SupabaseSink(createClient(url, key, await serverClientOptions())) : new MemorySink();
  console.log(`[sync] destino: ${sink.name}`);
  const ids = (SYNC_GROUPS as Record<string, string[]>)[target] ?? [target];
  let failed = 0;
  for (const id of ids) {
    const adapter = createAdapter(id as Parameters<typeof createAdapter>[0]);
    const { run } = await runAdapter(adapter, sink, { triggeredBy: "cli" });
    console.log(`[sync] ${id}: ${run.status} — ${run.items_fetched} obtenidos, ${run.items_created} creados, ${run.items_updated} actualizados, ${run.items_unchanged} sin cambios, ${run.error_count} errores (${run.duration_ms} ms)${run.message ? ` — ${run.message}` : ""}`);
    if (run.status === "FAILED") failed++;
  }
  process.exit(failed && failed === ids.length ? 1 : 0);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
