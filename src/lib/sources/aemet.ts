import { CITY } from "@/lib/config";
import { fetchJson, fetchWithPolicy, HttpError } from "@/lib/http";
import { WeatherSnapshotSchema, type SourceDefinition, type WeatherDay, type WeatherSnapshot } from "@/lib/schemas";
import { fetchMeteoalarmWarnings } from "./meteoalarm";
import type { SourceAdapter, ValidationOutcome } from "./types";

/**
 * Meteorología: AEMET OpenData (fuente principal, requiere API key gratuita) con
 * fallback a Open-Meteo (sin clave). La fuente utilizada se identifica siempre en
 * el snapshot (`source_name`) y se muestra al usuario.
 */
export const AEMET_SOURCE: SourceDefinition = {
  id: "aemet",
  name: "AEMET OpenData — Predicción municipal",
  owner: "Agencia Estatal de Meteorología (AEMET)",
  url: "https://opendata.aemet.es/",
  kind: "api",
  licence: "Aviso legal AEMET OpenData: reutilización permitida citando la fuente (© AEMET)",
  attribution: "Fuente: AEMET",
  frequency_minutes: 30,
  restrictions: "Cuota de peticiones por API key. Cachear ≥15 min. Clave solo en servidor.",
  enabled: true,
  last_reviewed: "2026-09-06",
};

export const OPEN_METEO_SOURCE: SourceDefinition = {
  id: "open_meteo",
  name: "Open-Meteo (fallback) + Marine",
  owner: "Open-Meteo.com",
  url: "https://open-meteo.com/",
  kind: "api",
  licence: "CC-BY 4.0 (uso no comercial gratuito; atribución obligatoria)",
  attribution: "Datos: Open-Meteo.com",
  frequency_minutes: 30,
  restrictions: "≤10.000 req/día. Usar solo como fallback y para estado del mar.",
  enabled: true,
  last_reviewed: "2026-09-06",
};

// ----------------------------------------------------------------------------
// AEMET
// ----------------------------------------------------------------------------
interface AemetEnvelope { descripcion: string; estado: number; datos?: string; metadatos?: string }
interface AemetDia {
  fecha: string;
  temperatura: { maxima: number; minima: number };
  humedadRelativa?: { maxima: number; minima: number };
  estadoCielo: Array<{ value: string; periodo?: string; descripcion: string }>;
  probPrecipitacion: Array<{ value: number; periodo?: string }>;
  viento: Array<{ direccion: string; velocidad: number; periodo?: string }>;
  uvMax?: number;
}
interface AemetPrediccion { elaborado: string; nombre: string; prediccion: { dia: AemetDia[] } }

function pickPeriod<T extends { periodo?: string }>(arr: T[] | undefined): T | undefined {
  if (!arr?.length) return undefined;
  return arr.find((x) => x.periodo === "00-24") ?? arr.find((x) => x.periodo === "12-24") ?? arr[0];
}

async function fetchAemetDatos<T>(apiKey: string, path: string): Promise<T> {
  const url = `https://opendata.aemet.es/opendata/api/${path}`;
  const env = await fetchJson<AemetEnvelope>(url, { headers: { api_key: apiKey }, timeoutMs: 15000, minIntervalMs: 1200, revalidate: 0 });
  if (env.estado !== 200 || !env.datos) throw new Error(`AEMET: ${env.descripcion ?? env.estado}`);
  const res = await fetchWithPolicy(env.datos, { timeoutMs: 15000, minIntervalMs: 500, revalidate: 0 });
  if (!res.ok) throw new HttpError(res.status, env.datos);
  const buf = await res.arrayBuffer();
  const ct = res.headers.get("content-type") ?? "";
  const text = new TextDecoder(/iso-8859|latin/i.test(ct) ? "latin1" : "utf-8").decode(buf);
  return JSON.parse(text) as T;
}

export function normalizeAemet(pred: AemetPrediccion, now: Date): WeatherSnapshot {
  const days: WeatherDay[] = pred.prediccion.dia.slice(0, 7).map((d) => {
    const sky = pickPeriod(d.estadoCielo);
    const rain = pickPeriod(d.probPrecipitacion);
    const wind = pickPeriod(d.viento);
    return {
      date: d.fecha.slice(0, 10),
      temp_max: d.temperatura?.maxima ?? null,
      temp_min: d.temperatura?.minima ?? null,
      sky: sky?.descripcion ?? null,
      sky_code: sky?.value ?? null,
      rain_probability: typeof rain?.value === "number" ? rain.value : null,
      wind_kmh: typeof wind?.velocidad === "number" ? wind.velocidad : null,
      wind_direction: wind?.direccion ?? null,
      humidity: d.humedadRelativa ? Math.round((d.humedadRelativa.maxima + d.humedadRelativa.minima) / 2) : null,
      uv_index: d.uvMax ?? null,
    };
  });
  const today = days[0];
  return {
    location: pred.nombre || CITY.name,
    current_temp: null,
    current_sky: today?.sky ?? null,
    current_sky_code: today?.sky_code ?? null,
    current_wind_kmh: today?.wind_kmh ?? null,
    current_wind_direction: today?.wind_direction ?? null,
    current_humidity: today?.humidity ?? null,
    days,
    warnings: [],
    sea: null,
    source_id: AEMET_SOURCE.id,
    source_name: "AEMET",
    source_url: "https://www.aemet.es/es/eltiempo/prediccion/municipios/castello-de-la-plana-id12040",
    fetched_at: now.toISOString(),
    source_updated_at: pred.elaborado ? new Date(pred.elaborado).toISOString() : null,
  };
}

// ----------------------------------------------------------------------------
// Open-Meteo
// ----------------------------------------------------------------------------
const WMO: Record<number, string> = {
  0: "Despejado", 1: "Mayormente despejado", 2: "Parcialmente nuboso", 3: "Cubierto", 45: "Niebla", 48: "Niebla con escarcha",
  51: "Llovizna ligera", 53: "Llovizna", 55: "Llovizna intensa", 61: "Lluvia ligera", 63: "Lluvia", 65: "Lluvia intensa",
  66: "Lluvia helada", 67: "Lluvia helada intensa", 71: "Nieve ligera", 73: "Nieve", 75: "Nieve intensa", 77: "Granos de nieve",
  80: "Chubascos ligeros", 81: "Chubascos", 82: "Chubascos fuertes", 85: "Chubascos de nieve", 86: "Chubascos de nieve fuertes",
  95: "Tormenta", 96: "Tormenta con granizo", 99: "Tormenta con granizo fuerte",
};

export function wmoDescription(code: number | null | undefined): string | null {
  return code == null ? null : (WMO[code] ?? "Variable");
}

function degToCompass(deg: number | null | undefined): string | null {
  if (deg == null) return null;
  const dirs = ["N", "NE", "E", "SE", "S", "SO", "O", "NO"];
  return dirs[Math.round(deg / 45) % 8];
}

interface OpenMeteoResponse {
  current?: { temperature_2m: number; relative_humidity_2m: number; weather_code: number; wind_speed_10m: number; wind_direction_10m: number };
  daily?: { time: string[]; weather_code: number[]; temperature_2m_max: number[]; temperature_2m_min: number[]; precipitation_probability_max: (number | null)[]; wind_speed_10m_max: number[]; uv_index_max: (number | null)[] };
}
interface OpenMeteoMarine { current?: { wave_height: number | null; sea_surface_temperature?: number | null } }

export function normalizeOpenMeteo(data: OpenMeteoResponse, marine: OpenMeteoMarine | null, now: Date): WeatherSnapshot {
  const d = data.daily;
  const days: WeatherDay[] = (d?.time ?? []).map((date, i) => ({
    date,
    temp_max: d!.temperature_2m_max[i] ?? null,
    temp_min: d!.temperature_2m_min[i] ?? null,
    sky: wmoDescription(d!.weather_code[i]),
    sky_code: String(d!.weather_code[i]),
    rain_probability: d!.precipitation_probability_max?.[i] ?? null,
    wind_kmh: d!.wind_speed_10m_max?.[i] ?? null,
    wind_direction: null,
    humidity: null,
    uv_index: d!.uv_index_max?.[i] ?? null,
  }));
  return {
    location: CITY.name,
    current_temp: data.current?.temperature_2m ?? null,
    current_sky: wmoDescription(data.current?.weather_code),
    current_sky_code: data.current ? String(data.current.weather_code) : null,
    current_wind_kmh: data.current?.wind_speed_10m ?? null,
    current_wind_direction: degToCompass(data.current?.wind_direction_10m),
    current_humidity: data.current?.relative_humidity_2m ?? null,
    days,
    warnings: [],
    sea: marine?.current ? { wave_height_m: marine.current.wave_height ?? null, sea_temp: marine.current.sea_surface_temperature ?? null, source: "Open-Meteo Marine" } : null,
    source_id: OPEN_METEO_SOURCE.id,
    source_name: "Open-Meteo",
    source_url: "https://open-meteo.com/",
    fetched_at: now.toISOString(),
    source_updated_at: null,
  };
}

export async function fetchOpenMeteo(): Promise<{ data: OpenMeteoResponse; marine: OpenMeteoMarine | null }> {
  const { latitude, longitude } = CITY.center;
  const url = `https://api.open-meteo.com/v1/forecast?latitude=${latitude}&longitude=${longitude}&current=temperature_2m,relative_humidity_2m,weather_code,wind_speed_10m,wind_direction_10m&daily=weather_code,temperature_2m_max,temperature_2m_min,precipitation_probability_max,wind_speed_10m_max,uv_index_max&timezone=${encodeURIComponent(CITY.timezone)}&forecast_days=7`;
  const data = await fetchJson<OpenMeteoResponse>(url, { timeoutMs: 10000, minIntervalMs: 500, revalidate: 0 });
  let marine: OpenMeteoMarine | null = null;
  try {
    const g = CITY.graoCenter;
    marine = await fetchJson<OpenMeteoMarine>(`https://marine-api.open-meteo.com/v1/marine?latitude=${g.latitude}&longitude=${g.longitude + 0.03}&current=wave_height,sea_surface_temperature&timezone=${encodeURIComponent(CITY.timezone)}`, { timeoutMs: 10000, minIntervalMs: 500, revalidate: 0 });
  } catch {
    marine = null;
  }
  return { data, marine };
}

// ----------------------------------------------------------------------------
// Adaptador combinado
// ----------------------------------------------------------------------------
export type WeatherRaw = { kind: "aemet"; pred: AemetPrediccion; current?: OpenMeteoResponse["current"]; marine?: OpenMeteoMarine | null } | { kind: "open_meteo"; data: OpenMeteoResponse; marine: OpenMeteoMarine | null };

export function createAemetAdapter(options: { apiKey?: string; municipioId?: string } = {}): SourceAdapter<WeatherRaw, WeatherSnapshot, WeatherSnapshot> {
  return {
    definition: AEMET_SOURCE,
    async fetch(ctx) {
      const apiKey = options.apiKey ?? process.env.AEMET_API_KEY ?? "";
      const municipio = options.municipioId ?? process.env.AEMET_MUNICIPIO_ID ?? "12040";
      if (apiKey) {
        try {
          const pred = await fetchAemetDatos<AemetPrediccion[]>(apiKey, `prediccion/especifica/municipio/diaria/${municipio}`);
          // Temperatura actual y mar: AEMET no ofrece observación municipal directa; complementamos con Open-Meteo identificando la fuente.
          let current: OpenMeteoResponse["current"] | undefined;
          let marine: OpenMeteoMarine | null = null;
          try {
            const om = await fetchOpenMeteo();
            current = om.data.current;
            marine = om.marine;
          } catch {
            /* opcional */
          }
          return { kind: "aemet", pred: pred[0], current, marine };
        } catch (err) {
          ctx.warnings.push(`AEMET no disponible, usando Open-Meteo: ${err instanceof Error ? err.message : String(err)}`);
        }
      } else {
        // Estado de configuración, no una incidencia: no debe marcar la ejecución como PARTIAL
        ctx.log.info("aemet.no_api_key", { fallback: "open-meteo" });
      }
      const { data, marine } = await fetchOpenMeteo();
      return { kind: "open_meteo", data, marine };
    },
    async parse(raw, ctx) {
      // Avisos oficiales (AEMET vía Meteoalarm) sin API key; si falla, se sirve la predicción sin avisos
      let warnings: WeatherSnapshot["warnings"] = [];
      try {
        warnings = await fetchMeteoalarmWarnings(ctx.now);
      } catch (err) {
        ctx.warnings.push(`Meteoalarm no disponible: ${err instanceof Error ? err.message : String(err)}`);
      }
      if (raw.kind === "aemet") {
        const snap = normalizeAemet(raw.pred, ctx.now);
        if (raw.current) {
          snap.current_temp = raw.current.temperature_2m;
          snap.current_humidity = raw.current.relative_humidity_2m;
          snap.current_wind_kmh = raw.current.wind_speed_10m;
          snap.current_wind_direction = degToCompass(raw.current.wind_direction_10m);
        }
        if (raw.marine?.current) snap.sea = { wave_height_m: raw.marine.current.wave_height ?? null, sea_temp: raw.marine.current.sea_surface_temperature ?? null, source: "Open-Meteo Marine" };
        snap.warnings = warnings;
        return [snap];
      }
      return [{ ...normalizeOpenMeteo(raw.data, raw.marine, ctx.now), warnings }];
    },
    normalize(items) {
      return items;
    },
    validate(items): ValidationOutcome<WeatherSnapshot> {
      const valid: WeatherSnapshot[] = [];
      const invalid: ValidationOutcome<WeatherSnapshot>["invalid"] = [];
      for (const item of items) {
        const r = WeatherSnapshotSchema.safeParse(item);
        if (r.success) valid.push(r.data);
        else invalid.push({ item, error: r.error.message });
      }
      return { valid, invalid };
    },
    async save(items, ctx) {
      let res = { created: 0, updated: 0, unchanged: 0 };
      for (const s of items) res = await ctx.sink.saveWeather(s);
      return res;
    },
  };
}
