import { z } from "zod";
import { isoDateTime, SourceType } from "./common";

export const SourceDefinitionSchema = z.object({
  id: z.string(),
  name: z.string(),
  owner: z.string(),
  url: z.string(),
  kind: SourceType,
  licence: z.string().nullable(),
  attribution: z.string().nullable(),
  /** Frecuencia recomendada en minutos */
  frequency_minutes: z.number().int().positive(),
  restrictions: z.string().nullable(),
  enabled: z.boolean().default(true),
  /** Fuente deseable pero no garantizada (caída conocida o sin URL configurada): no degrada la salud global. */
  optional: z.boolean().optional(),
  last_reviewed: z.string().nullable(),
});
export type SourceDefinition = z.infer<typeof SourceDefinitionSchema>;

export const SyncRunStatus = z.enum(["RUNNING", "SUCCESS", "PARTIAL", "FAILED", "SKIPPED"]);

export const SourceSyncRunSchema = z.object({
  id: z.string(),
  source_id: z.string(),
  status: SyncRunStatus,
  started_at: isoDateTime,
  finished_at: isoDateTime.nullable(),
  duration_ms: z.number().int().nullable(),
  items_fetched: z.number().int().default(0),
  items_created: z.number().int().default(0),
  items_updated: z.number().int().default(0),
  items_unchanged: z.number().int().default(0),
  items_invalid: z.number().int().default(0),
  error_count: z.number().int().default(0),
  message: z.string().nullable(),
  triggered_by: z.string().nullable(),
});
export type SourceSyncRun = z.infer<typeof SourceSyncRunSchema>;

export const SourceErrorSchema = z.object({
  id: z.string(),
  source_id: z.string(),
  run_id: z.string().nullable(),
  level: z.enum(["warn", "error"]),
  message: z.string(),
  context: z.record(z.string(), z.unknown()).nullable(),
  created_at: isoDateTime,
});
export type SourceError = z.infer<typeof SourceErrorSchema>;

export interface SourceHealth {
  source: SourceDefinition;
  status: "ONLINE" | "DEGRADED" | "OFFLINE" | "NEVER_RUN" | "DISABLED";
  last_run: SourceSyncRun | null;
  /** Última ejecución con datos (SUCCESS o PARTIAL), aunque el último intento fallara */
  last_success: SourceSyncRun | null;
  recent_errors: SourceError[];
}
