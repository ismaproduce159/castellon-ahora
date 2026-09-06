import "server-only";
import type { ZodType } from "zod";
import { logger } from "@/lib/logger";

/** Valida filas de base de datos con Zod; descarta (y registra) las inválidas. */
export function parseRows<T>(schema: ZodType<T>, rows: unknown[] | null | undefined, context: string): T[] {
  const out: T[] = [];
  for (const row of rows ?? []) {
    const r = schema.safeParse(row);
    if (r.success) out.push(r.data);
    else logger.warn("db.row.invalid", { context, issues: r.error.issues.slice(0, 3).map((i) => `${i.path.join(".")}: ${i.message}`) });
  }
  return out;
}

export function parseRow<T>(schema: ZodType<T>, row: unknown, context: string): T | null {
  if (!row) return null;
  const r = schema.safeParse(row);
  if (r.success) return r.data;
  logger.warn("db.row.invalid", { context, issues: r.error.issues.slice(0, 3).map((i) => `${i.path.join(".")}: ${i.message}`) });
  return null;
}

/** Escapa comodines para consultas ilike. */
export function likeEscape(s: string): string {
  return s.replace(/[%_\\]/g, (m) => `\\${m}`);
}
