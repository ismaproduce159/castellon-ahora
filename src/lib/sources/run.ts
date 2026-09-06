import { randomUUID } from "node:crypto";
import { logger } from "@/lib/logger";
import type { SourceSyncRun } from "@/lib/schemas";
import type { Sink, SourceAdapter, SyncContext, SyncRunOutcome } from "./types";

/**
 * Orquesta un adaptador: fetch → parse → normalize → validate → save,
 * registrando la ejecución y los errores. Nunca borra contenido existente
 * cuando la fuente falla: simplemente registra el fallo.
 */
export async function runAdapter<Raw, Parsed, Item>(
  adapter: SourceAdapter<Raw, Parsed, Item>,
  sink: Sink,
  options: { triggeredBy?: string; now?: Date } = {},
): Promise<SyncRunOutcome> {
  const started = options.now ?? new Date();
  const runId = randomUUID();
  const ctx: SyncContext = { sink, now: started, log: logger, runId, triggeredBy: options.triggeredBy ?? "manual", warnings: [] };
  const base: SourceSyncRun = {
    id: runId,
    source_id: adapter.definition.id,
    status: "RUNNING",
    started_at: started.toISOString(),
    finished_at: null,
    duration_ms: null,
    items_fetched: 0,
    items_created: 0,
    items_updated: 0,
    items_unchanged: 0,
    items_invalid: 0,
    error_count: 0,
    message: null,
    triggered_by: ctx.triggeredBy,
  };

  if (!adapter.definition.enabled) {
    const run = { ...base, status: "SKIPPED" as const, finished_at: new Date().toISOString(), duration_ms: 0, message: "Fuente deshabilitada" };
    await sink.recordRun(run);
    return { run, items: [] };
  }

  logger.info("sync.start", { source: adapter.definition.id, runId, triggeredBy: ctx.triggeredBy });
  let items: Item[] = [];
  try {
    const raw = await adapter.fetch(ctx);
    const parsed = await adapter.parse(raw, ctx);
    const normalized = adapter.normalize(parsed, ctx);
    const { valid, invalid } = adapter.validate(normalized, ctx);
    for (const inv of invalid.slice(0, 20)) {
      await sink.recordError({
        id: randomUUID(),
        source_id: adapter.definition.id,
        run_id: runId,
        level: "warn",
        message: `Elemento inválido: ${inv.error}`,
        context: { item: safeContext(inv.item) },
        created_at: new Date().toISOString(),
      });
    }
    const result = await adapter.save(valid, ctx);
    items = valid;
    for (const w of ctx.warnings) {
      await sink.recordError({ id: randomUUID(), source_id: adapter.definition.id, run_id: runId, level: "warn", message: w, context: null, created_at: new Date().toISOString() });
    }
    const finished = new Date();
    const run: SourceSyncRun = {
      ...base,
      status: invalid.length > 0 || ctx.warnings.length > 0 ? "PARTIAL" : "SUCCESS",
      finished_at: finished.toISOString(),
      duration_ms: finished.getTime() - started.getTime(),
      items_fetched: parsed.length,
      items_created: result.created,
      items_updated: result.updated,
      items_unchanged: result.unchanged,
      items_invalid: invalid.length,
      error_count: invalid.length + ctx.warnings.length,
      message: invalid.length ? `${invalid.length} elementos descartados por validación` : null,
    };
    await sink.recordRun(run);
    logger.info("sync.done", { source: adapter.definition.id, runId, ...result, fetched: parsed.length, invalid: invalid.length, durationMs: run.duration_ms });
    return { run, items };
  } catch (err) {
    const finished = new Date();
    const message = err instanceof Error ? err.message : String(err);
    const run: SourceSyncRun = { ...base, status: "FAILED", finished_at: finished.toISOString(), duration_ms: finished.getTime() - started.getTime(), error_count: 1, message };
    await sink.recordError({ id: randomUUID(), source_id: adapter.definition.id, run_id: runId, level: "error", message, context: null, created_at: finished.toISOString() });
    await sink.recordRun(run);
    logger.error("sync.failed", { source: adapter.definition.id, runId, error: message });
    return { run, items: [] };
  }
}

function safeContext(item: unknown): unknown {
  try {
    const s = JSON.stringify(item);
    return s.length > 800 ? `${s.slice(0, 800)}…` : JSON.parse(s);
  } catch {
    return String(item);
  }
}
