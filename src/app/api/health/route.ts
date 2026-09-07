import { ok } from "@/lib/api";
import { getSourceHealth } from "@/lib/data/sources";
import { isDbMode } from "@/lib/data/sync";
import { getSupabaseAdmin } from "@/lib/supabase/admin";
import { logger } from "@/lib/logger";
import { getTucsLiveStatus } from "@/lib/realtime/tucs-live";

export const dynamic = "force-dynamic";

/**
 * Salud del servicio para monitorización externa (UptimeRobot, Better Stack, Vercel Checks…).
 * Público y sin secretos: estado global, base de datos y frescura de cada fuente oficial.
 * - `ok`: todo en orden · `degraded`: alguna fuente no opcional caída o caducada (la web sigue sirviendo el último dato)
 * - `warnings`: fuentes marcadas `optional` (caída conocida o sin URL) con problemas; no cambian el estado
 * - `down` (HTTP 503): la base de datos no responde en modo Supabase.
 */
export async function GET() {
  const started = Date.now();
  const mode = isDbMode() ? "db" : "memory";
  let db: { ok: boolean; latency_ms: number | null; error?: string } = { ok: true, latency_ms: null };
  if (mode === "db") {
    const t0 = Date.now();
    try {
      const { error } = await getSupabaseAdmin()!.from("source_sync_runs").select("id").limit(1);
      db = error ? { ok: false, latency_ms: Date.now() - t0, error: error.message } : { ok: true, latency_ms: Date.now() - t0 };
    } catch (err) {
      db = { ok: false, latency_ms: Date.now() - t0, error: err instanceof Error ? err.message : String(err) };
    }
  }

  let sources: Array<{ id: string; status: string; optional: boolean; last_run: string | null; last_run_status: string | null; last_success: string | null; age_minutes: number | null; frequency_minutes: number }> = [];
  try {
    const health = db.ok ? await getSourceHealth() : [];
    sources = health
      .filter((h) => h.source.kind !== "manual" && h.source.kind !== "curated")
      .map((h) => {
        const at = h.last_run?.finished_at ?? h.last_run?.started_at ?? null;
        const ok = h.last_success?.finished_at ?? h.last_success?.started_at ?? null;
        return {
          id: h.source.id,
          status: h.status,
          optional: Boolean(h.source.optional),
          last_run: at,
          last_run_status: h.last_run?.status ?? null,
          last_success: ok,
          age_minutes: ok ? Math.round((Date.now() - new Date(ok).getTime()) / 60000) : null,
          frequency_minutes: h.source.frequency_minutes,
        };
      });
  } catch (err) {
    logger.error("health.sources", { error: err instanceof Error ? err.message : String(err) });
  }

  const unhealthy = sources.filter((s) => s.status === "OFFLINE" || s.status === "DEGRADED");
  // Las fuentes opcionales (caída conocida, sin URL configurada) se informan como avisos, no degradan el estado
  const problems = unhealthy.filter((s) => !s.optional).map((s) => s.id);
  const warnings = unhealthy.filter((s) => s.optional).map((s) => s.id);
  const status = !db.ok ? "down" : problems.length ? "degraded" : "ok";
  return ok(
    {
      status,
      time: new Date().toISOString(),
      mode,
      version: { commit: process.env.VERCEL_GIT_COMMIT_SHA?.slice(0, 7) || null, env: process.env.VERCEL_ENV ?? process.env.NODE_ENV ?? null, region: process.env.VERCEL_REGION ?? null },
      db,
      sources,
      problems,
      warnings,
      realtime: { tucs_live: getTucsLiveStatus() },
      duration_ms: Date.now() - started,
    },
    { status: status === "down" ? 503 : 200, cache: "no-store" },
  );
}
