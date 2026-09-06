/**
 * Logging estructurado (JSON en producción, legible en desarrollo).
 * Nunca registrar secretos: las claves conocidas se redactan.
 */
type Level = "debug" | "info" | "warn" | "error";

const LEVELS: Record<Level, number> = { debug: 10, info: 20, warn: 30, error: 40 };
const SECRET_KEYS = /(key|secret|token|password|authorization)/i;

function currentLevel(): number {
  const env = process.env.LOG_LEVEL as Level | undefined;
  if (env && env in LEVELS) return LEVELS[env];
  return process.env.NODE_ENV === "production" ? LEVELS.info : LEVELS.debug;
}

function redact(meta: Record<string, unknown>): Record<string, unknown> {
  const out: Record<string, unknown> = {};
  for (const [k, v] of Object.entries(meta)) {
    if (SECRET_KEYS.test(k)) out[k] = "[redacted]";
    else if (typeof v === "string" && /api_key=/.test(v)) out[k] = v.replace(/api_key=[^&]+/g, "api_key=[redacted]");
    else out[k] = v;
  }
  return out;
}

function emit(level: Level, msg: string, meta?: Record<string, unknown>) {
  if (LEVELS[level] < currentLevel()) return;
  const record = { level, msg, time: new Date().toISOString(), ...(meta ? redact(meta) : {}) };
  const line = process.env.NODE_ENV === "production" ? JSON.stringify(record) : `[${level}] ${msg} ${meta ? JSON.stringify(redact(meta)) : ""}`;
  if (level === "error") console.error(line);
  else if (level === "warn") console.warn(line);
  else console.log(line);
}

export const logger = {
  debug: (msg: string, meta?: Record<string, unknown>) => emit("debug", msg, meta),
  info: (msg: string, meta?: Record<string, unknown>) => emit("info", msg, meta),
  warn: (msg: string, meta?: Record<string, unknown>) => emit("warn", msg, meta),
  error: (msg: string, meta?: Record<string, unknown>) => emit("error", msg, meta),
};
