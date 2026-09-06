import "server-only";
import { createHash } from "node:crypto";
import { NextResponse } from "next/server";
import { logger } from "@/lib/logger";
import { serverEnv } from "@/lib/env.server";

/** Clave de rate limit anónima: hash de la IP (no se almacena la IP). */
export function rateKeyFromRequest(req: Request): string {
  const ip = req.headers.get("x-forwarded-for")?.split(",")[0]?.trim() || req.headers.get("x-real-ip") || "unknown";
  return createHash("sha256").update(`${ip}|${process.env.CRON_SECRET ?? "salt"}`).digest("hex").slice(0, 24);
}

export function ok<T>(data: T, init: { status?: number; cache?: string } = {}) {
  return NextResponse.json(data, { status: init.status ?? 200, headers: init.cache ? { "Cache-Control": init.cache } : undefined });
}

export function fail(message: string, status = 400) {
  return NextResponse.json({ error: message }, { status });
}

/** Cache pública corta para endpoints de lectura (CDN). */
export const PUBLIC_CACHE = "public, s-maxage=60, stale-while-revalidate=300";
export const SHORT_CACHE = "public, s-maxage=20, stale-while-revalidate=60";

/** Autoriza llamadas de cron/sincronización mediante CRON_SECRET (Bearer o cabecera). */
export function isAuthorizedCron(req: Request): boolean {
  const secret = serverEnv.CRON_SECRET;
  if (!secret) return false;
  const auth = req.headers.get("authorization") ?? "";
  const header = req.headers.get("x-cron-secret") ?? "";
  return auth === `Bearer ${secret}` || header === secret;
}

export async function withHandler(name: string, fn: () => Promise<Response>): Promise<Response> {
  const started = Date.now();
  try {
    const res = await fn();
    logger.debug("api", { endpoint: name, status: res.status, duration: Date.now() - started });
    return res;
  } catch (err) {
    logger.error("api.error", { endpoint: name, duration: Date.now() - started, error: err instanceof Error ? err.message : String(err) });
    return fail("Información temporalmente no disponible", 503);
  }
}
