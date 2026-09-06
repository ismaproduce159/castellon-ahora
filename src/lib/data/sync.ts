import "server-only";
import { logger } from "@/lib/logger";
import type { SourceSyncRun } from "@/lib/schemas";
import { MemorySink } from "@/lib/sources/memory-sink";
import { createAdapter, SYNC_GROUPS, type SyncableSourceId } from "@/lib/sources/registry";
import { runAdapter } from "@/lib/sources/run";
import { SupabaseSink } from "@/lib/sources/supabase-sink";
import type { Sink } from "@/lib/sources/types";
import { getSupabaseAdmin } from "@/lib/supabase/admin";
import { getMemoryStore } from "./memory-store";

/** true cuando hay Supabase configurado con service role (modo base de datos). */
export function isDbMode(): boolean {
  return getSupabaseAdmin() !== null;
}

export function getSink(): Sink {
  const admin = getSupabaseAdmin();
  return admin ? new SupabaseSink(admin) : new MemorySink();
}

export async function syncSource(id: SyncableSourceId, opts: { triggeredBy?: string; light?: boolean } = {}): Promise<SourceSyncRun> {
  const sink = getSink();
  const adapter = createAdapter(id, { light: opts.light ?? sink.name === "memory" });
  const { run } = await runAdapter(adapter, sink, { triggeredBy: opts.triggeredBy });
  return run;
}

export async function syncGroup(group: keyof typeof SYNC_GROUPS | string, opts: { triggeredBy?: string } = {}): Promise<SourceSyncRun[]> {
  const ids = SYNC_GROUPS[group];
  if (!ids) throw new Error(`Grupo de sincronización desconocido: ${group}`);
  const runs: SourceSyncRun[] = [];
  for (const id of ids) runs.push(await syncSource(id, opts));
  return runs;
}

/**
 * Modo memoria (sin Supabase): garantiza que la fuente se haya sincronizado en los
 * últimos `ttlMinutes`. Deduplica ejecuciones concurrentes y nunca lanza: si la
 * fuente falla, la UI muestra "Información temporalmente no disponible".
 */
export async function ensureFresh(id: SyncableSourceId, ttlMinutes: number): Promise<void> {
  if (isDbMode()) return; // en modo DB la frescura la garantiza el cron
  if (process.env.NEXT_PHASE === "phase-production-build") return; // sin red durante el build
  const store = getMemoryStore();
  const last = store.syncedAt.get(id) ?? 0;
  if (Date.now() - last < ttlMinutes * 60000) return;
  // Backoff tras un fallo: no reintentar la misma fuente durante 5 minutos
  const failed = store.lastFailureAt.get(id) ?? 0;
  if (Date.now() - failed < 5 * 60000) return;
  const inflight = store.inflight.get(id);
  if (inflight) {
    await inflight;
    return;
  }
  const p = syncSource(id, { triggeredBy: "on-demand", light: true })
    .catch((err) => logger.error("ensureFresh.failed", { id, error: String(err) }))
    .finally(() => store.inflight.delete(id));
  store.inflight.set(id, p);
  await p;
}
