import "server-only";
import { SourceErrorSchema, SourceSyncRunSchema, type SourceError, type SourceHealth, type SourceSyncRun } from "@/lib/schemas";
import { SOURCE_DEFINITIONS } from "@/lib/sources/registry";
import { getSupabaseAdmin } from "@/lib/supabase/admin";
import { getMemoryStore } from "./memory-store";
import { isDbMode } from "./sync";
import { parseRows } from "./util";

export async function getSourceHealth(): Promise<SourceHealth[]> {
  let runs: SourceSyncRun[];
  let errors: SourceError[];
  if (isDbMode()) {
    const db = getSupabaseAdmin()!;
    const [{ data: r }, { data: e }] = await Promise.all([
      db.from("source_sync_runs").select("*").order("started_at", { ascending: false }).limit(400),
      db.from("source_errors").select("*").order("created_at", { ascending: false }).limit(200),
    ]);
    runs = parseRows(SourceSyncRunSchema, r, "runs");
    errors = parseRows(SourceErrorSchema, e, "errors");
  } else {
    const store = getMemoryStore();
    runs = store.runs;
    errors = store.errors;
  }
  const now = Date.now();
  return SOURCE_DEFINITIONS.map((source) => {
    // Open-Meteo se ejecuta dentro del adaptador de AEMET (fallback y estado del mar)
    const runSourceId = source.id === "open_meteo" || source.id === "meteoalarm" ? "aemet" : source.id;
    const last = runs.find((r) => r.source_id === runSourceId && r.status !== "RUNNING") ?? null;
    const lastSuccess = runs.find((r) => r.source_id === runSourceId && (r.status === "SUCCESS" || r.status === "PARTIAL")) ?? null;
    const recent = errors.filter((e) => e.source_id === source.id).slice(0, 5);
    let status: SourceHealth["status"] = "NEVER_RUN";
    if (!source.enabled) status = "DISABLED";
    else if (source.kind === "manual" || source.kind === "curated") status = "ONLINE";
    else if (last) {
      const ageMin = (now - new Date(last.finished_at ?? last.started_at).getTime()) / 60000;
      const successAgeMin = lastSuccess ? (now - new Date(lastSuccess.finished_at ?? lastSuccess.started_at).getTime()) / 60000 : Infinity;
      const stale = source.frequency_minutes > 0 && successAgeMin > source.frequency_minutes * 3;
      // Si el último intento falló pero hay datos recientes (p. ej. sincronizados desde otro entorno), es DEGRADED, no OFFLINE
      if (last.status === "FAILED") status = stale ? "OFFLINE" : "DEGRADED";
      else if (last.status === "PARTIAL" || (source.frequency_minutes > 0 && ageMin > source.frequency_minutes * 3)) status = "DEGRADED";
      else status = "ONLINE";
    }
    return { source, status, last_run: last, last_success: lastSuccess, recent_errors: recent };
  });
}

export async function getRecentRuns(limit = 40): Promise<SourceSyncRun[]> {
  if (isDbMode()) {
    const { data } = await getSupabaseAdmin()!.from("source_sync_runs").select("*").order("started_at", { ascending: false }).limit(limit);
    return parseRows(SourceSyncRunSchema, data, "runs");
  }
  return getMemoryStore().runs.slice(0, limit);
}

export async function getRecentErrors(limit = 50): Promise<SourceError[]> {
  if (isDbMode()) {
    const { data } = await getSupabaseAdmin()!.from("source_errors").select("*").order("created_at", { ascending: false }).limit(limit);
    return parseRows(SourceErrorSchema, data, "errors");
  }
  return getMemoryStore().errors.slice(0, limit);
}
