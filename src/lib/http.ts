import { logger } from "@/lib/logger";

/**
 * Cliente HTTP para fuentes externas:
 *  - timeout
 *  - reintentos limitados con backoff exponencial
 *  - rate limiting por host (intervalo mínimo entre peticiones)
 *  - User-Agent identificable
 * Nunca evade mecanismos anti-bot ni usa proxies.
 */
export interface FetchPolicy {
  timeoutMs?: number;
  retries?: number;
  /** Intervalo mínimo entre peticiones al mismo host */
  minIntervalMs?: number;
  headers?: Record<string, string>;
  /** Revalidación de caché de Next (ignorado fuera de Next) */
  revalidate?: number | false;
  /** Solo para hosts oficiales con certificados rotos conocidos. No se usa por defecto. */
  method?: "GET" | "POST";
  body?: BodyInit;
}

const lastRequestByHost = new Map<string, number>();
const RETRYABLE = new Set([408, 425, 429, 500, 502, 503, 504]);

export function getUserAgent(): string {
  return process.env.SCRAPER_USER_AGENT || "CastellonAhoraBot/0.1 (+https://example.com/bot)";
}

const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));

async function respectRateLimit(host: string, minIntervalMs: number) {
  const last = lastRequestByHost.get(host) ?? 0;
  const wait = last + minIntervalMs - Date.now();
  if (wait > 0) await sleep(wait);
  lastRequestByHost.set(host, Date.now());
}

export class HttpError extends Error {
  constructor(
    public readonly status: number,
    public readonly url: string,
    message?: string,
  ) {
    super(message ?? `HTTP ${status} for ${url}`);
    this.name = "HttpError";
  }
}

export async function fetchWithPolicy(url: string, policy: FetchPolicy = {}): Promise<Response> {
  const { timeoutMs = 15000, retries = 2, minIntervalMs = 1000, headers = {}, revalidate, method = "GET", body } = policy;
  const host = new URL(url).host;
  let attempt = 0;
  let lastError: unknown;
  while (attempt <= retries) {
    await respectRateLimit(host, minIntervalMs);
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), timeoutMs);
    const started = Date.now();
    try {
      const init: RequestInit & { next?: { revalidate?: number | false } } = {
        method,
        body,
        signal: controller.signal,
        headers: { "User-Agent": getUserAgent(), Accept: "application/json, text/html;q=0.9, */*;q=0.8", ...headers },
      };
      if (revalidate !== undefined) init.next = { revalidate };
      else init.cache = "no-store";
      const res = await fetch(url, init);
      clearTimeout(timer);
      logger.debug("http.fetch", { url, status: res.status, duration: Date.now() - started, attempt });
      if (RETRYABLE.has(res.status) && attempt < retries) {
        attempt++;
        await sleep(500 * 2 ** attempt);
        continue;
      }
      return res;
    } catch (err) {
      clearTimeout(timer);
      lastError = err;
      logger.warn("http.error", { url, attempt, error: String(err) });
      if (attempt >= retries) break;
      attempt++;
      await sleep(500 * 2 ** attempt);
    }
  }
  throw lastError instanceof Error ? lastError : new Error(`fetch failed: ${url}`);
}

export async function fetchJson<T = unknown>(url: string, policy: FetchPolicy = {}): Promise<T> {
  const res = await fetchWithPolicy(url, { ...policy, headers: { Accept: "application/json", ...(policy.headers ?? {}) } });
  if (!res.ok) throw new HttpError(res.status, url);
  return (await res.json()) as T;
}

export async function fetchText(url: string, policy: FetchPolicy = {}): Promise<string> {
  const res = await fetchWithPolicy(url, policy);
  if (!res.ok) throw new HttpError(res.status, url);
  return await res.text();
}

export async function fetchBuffer(url: string, policy: FetchPolicy = {}): Promise<Uint8Array> {
  const res = await fetchWithPolicy(url, { timeoutMs: 120000, ...policy });
  if (!res.ok) throw new HttpError(res.status, url);
  return new Uint8Array(await res.arrayBuffer());
}
