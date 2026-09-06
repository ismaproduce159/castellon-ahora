import type { Instrumentation } from "next";

/**
 * Captura errores no controlados del servidor (RSC, rutas, acciones) con logging
 * estructurado. Si existe SENTRY_DSN se reenvían a Sentry mediante su API de envelopes
 * (sin SDK), manteniendo la dependencia opcional.
 */
export const onRequestError: Instrumentation.onRequestError = async (error, request, context) => {
  const err = error instanceof Error ? error : new Error(String(error));
  const record = { level: "error", msg: "request.error", time: new Date().toISOString(), path: request.path, method: request.method, routeType: context.routeType, routerKind: context.routerKind, error: err.message, digest: (error as { digest?: string }).digest };
  console.error(JSON.stringify(record));
  const dsn = process.env.SENTRY_DSN;
  if (!dsn) return;
  try {
    const u = new URL(dsn);
    const projectId = u.pathname.replace(/^\//, "");
    const endpoint = `${u.protocol}//${u.host}/api/${projectId}/envelope/?sentry_key=${u.username}&sentry_version=7`;
    const eventId = crypto.randomUUID().replace(/-/g, "");
    const event = { event_id: eventId, timestamp: Date.now() / 1000, platform: "node", level: "error", environment: process.env.VERCEL_ENV ?? process.env.NODE_ENV, request: { url: request.path, method: request.method }, tags: { routeType: context.routeType }, exception: { values: [{ type: err.name, value: err.message, stacktrace: err.stack ? { frames: err.stack.split("\n").slice(1, 15).map((l) => ({ function: l.trim() })) } : undefined }] } };
    const body = `${JSON.stringify({ event_id: eventId, sent_at: new Date().toISOString() })}\n${JSON.stringify({ type: "event" })}\n${JSON.stringify(event)}`;
    await fetch(endpoint, { method: "POST", body, headers: { "Content-Type": "application/x-sentry-envelope" } });
  } catch {
    /* la observabilidad nunca debe romper la petición */
  }
};
