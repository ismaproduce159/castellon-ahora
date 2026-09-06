import { fetchJson } from "@/lib/http";
import type { SourceDefinition } from "@/lib/schemas";
import type { z } from "zod";
import type { WeatherWarningSchema } from "@/lib/schemas/weather";

/**
 * Avisos meteorológicos oficiales (AEMET) a través del feed público de Meteoalarm (EUMETNET),
 * formato CAP en JSON, sin API key. Zonas de Castelló de la Plana: ES245 «Litoral sur de
 * Castellón» y ES865 «Costa - Litoral sur de Castellón» (fenómenos costeros).
 */
export const METEOALARM_SOURCE: SourceDefinition = {
  id: "meteoalarm",
  name: "Meteoalarm — Avisos meteorológicos (AEMET)",
  owner: "EUMETNET / AEMET",
  url: "https://feeds.meteoalarm.org/api/v1/warnings/feeds-spain",
  kind: "open_data",
  licence: "Meteoalarm: uso con atribución («Fuente: AEMET vía Meteoalarm»)",
  attribution: "Avisos: AEMET vía Meteoalarm",
  frequency_minutes: 30,
  restrictions: "Feed nacional (~2,5 MB): consultar como máximo cada 30 min y filtrar por zona.",
  enabled: true,
  last_reviewed: "2026-09-06",
};

export const CASTELLO_EMMA_IDS = new Set(["ES245", "ES865"]);
export type WeatherWarning = z.infer<typeof WeatherWarningSchema>;

interface CapInfo {
  language?: string;
  event?: string;
  headline?: string;
  description?: string;
  severity?: string;
  onset?: string;
  effective?: string;
  expires?: string;
  web?: string;
  area?: Array<{ areaDesc?: string; geocode?: Array<{ value: string; valueName: string }> }>;
  parameter?: Array<{ value: string; valueName: string }>;
}
export interface MeteoalarmFeed {
  warnings: Array<{ alert: { identifier?: string; msgType?: string; status?: string; info?: CapInfo[] } }>;
}

const LEVEL: Record<string, WeatherWarning["level"]> = { yellow: "amarillo", orange: "naranja", red: "rojo" };

/** Convierte el feed CAP en avisos vigentes (o futuros) para las zonas indicadas. */
export function extractWarnings(feed: MeteoalarmFeed, now: Date, zones = CASTELLO_EMMA_IDS): WeatherWarning[] {
  const out: WeatherWarning[] = [];
  const seen = new Set<string>();
  for (const w of feed.warnings ?? []) {
    if (w.alert.status && w.alert.status !== "Actual") continue;
    if (w.alert.msgType === "Cancel") continue;
    const info = (w.alert.info ?? []).find((i) => (i.language ?? "").startsWith("es")) ?? w.alert.info?.[0];
    if (!info) continue;
    const inZone = (info.area ?? []).some((a) => (a.geocode ?? []).some((g) => zones.has(g.value)));
    if (!inZone) continue;
    if (info.expires && new Date(info.expires).getTime() < now.getTime()) continue;
    const color = (info.parameter ?? []).find((p) => p.valueName === "awareness_level")?.value.split(";")[1]?.trim().toLowerCase();
    // Nivel verde/blanco = sin riesgo: AEMET los publica igualmente, pero no son avisos
    if (color === "green" || color === "white" || (!color && info.severity === "Minor")) continue;
    const level = LEVEL[color ?? ""] ?? (info.severity === "Extreme" ? "rojo" : info.severity === "Severe" ? "naranja" : "amarillo");
    const phenomenon = `${info.event ?? info.headline ?? "Aviso meteorológico"}${info.description ? ` — ${info.description}` : ""}`.trim();
    const key = `${level}|${info.event}|${info.onset ?? info.effective}`;
    if (seen.has(key)) continue;
    seen.add(key);
    out.push({ level, phenomenon, valid_from: info.onset ?? info.effective ?? null, valid_until: info.expires ?? null, source_url: info.web ?? "https://www.aemet.es/es/eltiempo/prediccion/avisos" });
  }
  const order = { rojo: 0, naranja: 1, amarillo: 2 };
  return out.sort((a, b) => order[a.level] - order[b.level]);
}

export async function fetchMeteoalarmWarnings(now = new Date()): Promise<WeatherWarning[]> {
  const feed = await fetchJson<MeteoalarmFeed>(METEOALARM_SOURCE.url, { timeoutMs: 20000, retries: 1, minIntervalMs: 2000, revalidate: 0 });
  return extractWarnings(feed, now);
}
