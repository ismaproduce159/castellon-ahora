import { logger } from "@/lib/logger";

/**
 * Tiempo real del autobús urbano de Castelló (TUCS) a partir del widget público de tucs.es
 * («¿A qué hora pasará el autobús por mi parada?»). NO es una API oficial: el widget carga los
 * tiempos por AJAX desde admin-ajax.php y aquí se llama a ese mismo endpoint con un User-Agent
 * identificable, caché agresiva (45 s por parada), una petición por segundo como máximo hacia
 * tucs.es, timeout de 8 s y dos reintentos. El campo `source` nunca se elimina de las respuestas.
 */
export const TUCS_LIVE_SOURCE = "tucs.es (widget público, tiempo real no oficial)";
export const TUCS_LIVE_DISCLAIMER = "Datos de tiempo real obtenidos del widget público de tucs.es sin acuerdo con el operador; pueden fallar o desaparecer. Ante cualquier duda, consulta tucs.es.";

const ENDPOINT = process.env.TUCS_LIVE_ENDPOINT || "https://www.tucs.es/wp-admin/admin-ajax.php";
// tucs.es devuelve 503 a los User-Agent que contienen «Bot»; este identificador es honesto (nombre + URL de contacto) sin fingir un navegador
const USER_AGENT = process.env.TUCS_LIVE_USER_AGENT || "CastellonAhora/1.0 (+https://castellon-ahora.vercel.app; contacto)";
export const TUCS_LIVE_ENABLED = (process.env.TUCS_LIVE_ENABLED ?? "true") !== "false";
const CACHE_TTL_MS = Number(process.env.TUCS_LIVE_CACHE_MS ?? 45_000);
const TIMEOUT_MS = 8_000;
const RETRIES = 2;
const MIN_INTERVAL_MS = 1_000;

export interface TucsArrival {
  /** Nombre corto de la línea tal y como lo publica TUCS (L1, L10, LGN…) */
  line: string;
  /** Minutos hasta la llegada (0 = inminente); null si solo hay hora */
  minutes: number | null;
  /** Hora aproximada HH:MM si el widget la incluye */
  time: string | null;
  /** Texto del destino o descripción si aparece */
  destination: string | null;
  /** Fragmento de texto original del que se extrajo */
  raw: string;
}

export interface TucsLiveResult {
  stop_code: string;
  arrivals: TucsArrival[];
  /** false cuando tucs.es responde «no disponemos de la información» (fuera de servicio o sin datos) */
  available: boolean;
  message: string | null;
  fetched_at: string;
  source: string;
  cached: boolean;
  latency_ms: number;
}

export interface TucsLiveStatus {
  enabled: boolean;
  last_success_at: string | null;
  last_error_at: string | null;
  last_error: string | null;
  requests: number;
  cache_hits: number;
}

const status: TucsLiveStatus = { enabled: TUCS_LIVE_ENABLED, last_success_at: null, last_error_at: null, last_error: null, requests: 0, cache_hits: 0 };
const cache = new Map<string, { at: number; value: TucsLiveResult }>();
const inflight = new Map<string, Promise<TucsLiveResult>>();

export function getTucsLiveStatus(): TucsLiveStatus {
  return { ...status };
}

/** Solo para tests: vacía caché, cola y contadores. */
export function _resetTucsLive() {
  cache.clear();
  inflight.clear();
  queueTail = Promise.resolve();
  lastRequestAt = 0;
  Object.assign(status, { last_success_at: null, last_error_at: null, last_error: null, requests: 0, cache_hits: 0 });
}

// ---- Cola global: una petición por segundo hacia tucs.es, independiente de la caché ----
let queueTail: Promise<unknown> = Promise.resolve();
let lastRequestAt = 0;
function throttle<T>(fn: () => Promise<T>): Promise<T> {
  const run = async () => {
    const wait = lastRequestAt + MIN_INTERVAL_MS - Date.now();
    if (wait > 0) await new Promise((r) => setTimeout(r, wait));
    lastRequestAt = Date.now();
    return fn();
  };
  const p = queueTail.then(run, run);
  queueTail = p.catch(() => undefined);
  return p;
}

// ---- Parser ----
const stripHtml = (html: string) =>
  html
    .replace(/<style[\s\S]*?<\/style>/gi, " ")
    .replace(/<script[\s\S]*?<\/script>/gi, " ")
    .replace(/<\/(p|div|li|tr|h[1-6]|br)>/gi, "\n")
    .replace(/<br\s*\/?>/gi, "\n")
    .replace(/<[^>]+>/g, " ")
    .replace(/&nbsp;|&#160;/g, " ")
    .replace(/&amp;/g, "&")
    .replace(/&#(\d+);/g, (_, n) => String.fromCharCode(Number(n)))
    .replace(/[ \t]+/g, " ")
    .replace(/\n\s*\n+/g, "\n")
    .trim();

const NO_DATA_RE = /no disponemos de la informaci|sin informaci[oó]n|no hay datos|fuera de servicio/i;

/**
 * Extrae llegadas del HTML/texto del widget. Formatos contemplados:
 *  1) JSON `{ infoLines: "<html>" }` (formato real observado)
 *  2) HTML con filas por línea
 *  3) Texto plano «LÍNEA L4 · 5 Min. Aprox. 12:34»
 */
export function parseTucsArrivals(payload: string): { arrivals: TucsArrival[]; available: boolean; message: string | null } {
  let body = payload;
  try {
    const json = JSON.parse(payload) as unknown;
    if (typeof json === "string") body = json;
    else if (json && typeof json === "object" && "infoLines" in json) body = String((json as { infoLines: unknown }).infoLines ?? "");
  } catch {
    /* no era JSON: HTML o texto directamente */
  }
  const text = stripHtml(body);
  if (!text) return { arrivals: [], available: false, message: "Respuesta vacía" };
  if (NO_DATA_RE.test(text)) return { arrivals: [], available: false, message: text.split("\n").find((l) => NO_DATA_RE.test(l))?.trim() ?? "Sin información" };

  const arrivals: TucsArrival[] = [];
  const lines = text.split("\n").map((l) => l.trim()).filter(Boolean);
  const lineRe = /\b(L\s?\d{1,2}[A-Z]?|LGN|LGS|LM)\b/i;
  for (const l of lines) {
    const lm = l.match(lineRe);
    if (!lm) continue;
    const min = l.match(/(\d{1,3})\s*min(?:utos?|\.)?/i);
    const minutes = min ? Number(min[1]) : /inminente|llegando|en parada|ahora/i.test(l) ? 0 : null;
    const time = l.match(/\b(\d{1,2}:\d{2})\b/)?.[1] ?? null;
    if (minutes === null && !time) continue; // una mención de línea sin tiempo no es una llegada
    const destination =
      l
        .replace(lm[0], " ")
        .replace(/l[ií]nea/gi, " ")
        .replace(/(\d{1,3})\s*min(?:utos?|\.)?/gi, " ")
        .replace(/aprox\.?\s*(\d{1,2}:\d{2})?/gi, " ")
        .replace(/\b\d{1,2}:\d{2}\b/g, " ")
        .replace(/inminente|llegando|en parada/gi, " ")
        .replace(/[·|]+/g, " ")
        .replace(/\s[-–]\s/g, " - ")
        .replace(/\s+/g, " ")
        .replace(/^[\s\-–]+|[\s\-–]+$/g, "")
        .trim() || null;
    arrivals.push({ line: lm[1].replace(/\s+/g, "").toUpperCase(), minutes, time, destination, raw: l });
  }
  arrivals.sort((a, b) => (a.minutes ?? 9999) - (b.minutes ?? 9999) || (a.time ?? "").localeCompare(b.time ?? ""));
  return { arrivals, available: arrivals.length > 0, message: arrivals.length ? null : "Sin llegadas reconocibles en la respuesta" };
}

async function fetchOnce(stopCode: string, stopName: string): Promise<string> {
  const ctrl = new AbortController();
  const timer = setTimeout(() => ctrl.abort(), TIMEOUT_MS);
  try {
    const body = new URLSearchParams({ action: "loadRealTimeLines", idBusStop: stopCode, nameBusStop: stopName });
    const res = await fetch(ENDPOINT, {
      method: "POST",
      headers: { "Content-Type": "application/x-www-form-urlencoded; charset=UTF-8", "User-Agent": USER_AGENT, Accept: "*/*", "X-Requested-With": "XMLHttpRequest", Referer: "https://www.tucs.es/" },
      body,
      signal: ctrl.signal,
      cache: "no-store",
    });
    if (!res.ok) throw new Error(`tucs.es respondió HTTP ${res.status}`);
    return await res.text();
  } finally {
    clearTimeout(timer);
  }
}

/** Llegadas en tiempo real de una parada (número de parada TUCS = stop_id del GTFS). */
export async function getTucsArrivals(stopCode: string, stopName = ""): Promise<TucsLiveResult> {
  const code = String(stopCode).trim();
  if (!TUCS_LIVE_ENABLED) return { stop_code: code, arrivals: [], available: false, message: "Tiempo real de TUCS desactivado", fetched_at: new Date().toISOString(), source: TUCS_LIVE_SOURCE, cached: false, latency_ms: 0 };
  const hit = cache.get(code);
  if (hit && Date.now() - hit.at < CACHE_TTL_MS) {
    status.cache_hits++;
    return { ...hit.value, cached: true };
  }
  const pending = inflight.get(code);
  if (pending) return pending;
  const p = (async () => {
    const started = Date.now();
    let lastErr: unknown;
    for (let attempt = 0; attempt <= RETRIES; attempt++) {
      try {
        status.requests++;
        const raw = await throttle(() => fetchOnce(code, stopName || code));
        const parsed = parseTucsArrivals(raw);
        const value: TucsLiveResult = { stop_code: code, ...parsed, fetched_at: new Date().toISOString(), source: TUCS_LIVE_SOURCE, cached: false, latency_ms: Date.now() - started };
        cache.set(code, { at: Date.now(), value });
        status.last_success_at = value.fetched_at;
        logger.info("tucs_live.fetch", { stop: code, arrivals: parsed.arrivals.length, available: parsed.available, latency: value.latency_ms, attempt });
        return value;
      } catch (err) {
        lastErr = err;
        if (attempt < RETRIES) await new Promise((r) => setTimeout(r, 300 * 3 ** attempt));
      }
    }
    const message = lastErr instanceof Error ? lastErr.message : String(lastErr);
    status.last_error_at = new Date().toISOString();
    status.last_error = message;
    logger.warn("tucs_live.failed", { stop: code, error: message });
    throw new Error(message);
  })().finally(() => inflight.delete(code));
  inflight.set(code, p);
  return p;
}
