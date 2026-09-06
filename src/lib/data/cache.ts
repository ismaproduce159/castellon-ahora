import "server-only";

/**
 * Memo TTL en proceso con deduplicación de peticiones concurrentes.
 * Se usa para lecturas de base de datos y para no recalcular agregados en cada
 * render. En Vercel Fluid Compute la instancia se reutiliza entre peticiones.
 */
interface Entry {
  value: unknown;
  expires: number;
}

declare global {
  var __castellonMemo: { entries: Map<string, Entry>; inflight: Map<string, Promise<unknown>> } | undefined;
}

function state() {
  if (!globalThis.__castellonMemo) globalThis.__castellonMemo = { entries: new Map(), inflight: new Map() };
  return globalThis.__castellonMemo;
}

export async function memo<T>(key: string, ttlMs: number, fn: () => Promise<T>): Promise<T> {
  const s = state();
  const hit = s.entries.get(key);
  if (hit && hit.expires > Date.now()) return hit.value as T;
  const running = s.inflight.get(key);
  if (running) return running as Promise<T>;
  const p = fn()
    .then((value) => {
      s.entries.set(key, { value, expires: Date.now() + ttlMs });
      return value;
    })
    .finally(() => s.inflight.delete(key));
  s.inflight.set(key, p);
  return p;
}

export function invalidateMemo(prefix: string): void {
  const s = state();
  for (const k of s.entries.keys()) if (k.startsWith(prefix)) s.entries.delete(k);
}

export const TTL = {
  short: 60_000,
  medium: 5 * 60_000,
  long: 30 * 60_000,
} as const;
