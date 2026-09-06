import { fetchJson } from "@/lib/http";
import { TransportAlertSchema, type SourceDefinition, type TransportAlert } from "@/lib/schemas";
import { truncate } from "@/lib/text";
import type { SourceAdapter, ValidationOutcome } from "./types";

/**
 * Renfe — Cercanías (C-6 València–Castelló).
 * Renfe publica GTFS-Realtime abierto en gtfsrt.renfe.com (alerts, trip_updates,
 * vehicle_positions, también en JSON). El GTFS estático de Cercanías se configura en
 * RENFE_GTFS_URL cuando se disponga de la URL oficial vigente (no se asume).
 * Este adaptador integra los avisos relevantes para las estaciones del área:
 * Castelló, Vila-real, Borriana, Benicàssim, Orpesa (y València).
 */
export const RENFE_SOURCE: SourceDefinition = {
  id: "renfe_alerts",
  name: "Renfe — Avisos Cercanías (GTFS-RT)",
  owner: "Renfe Viajeros (data.renfe.com)",
  url: "https://gtfsrt.renfe.com/alerts.json",
  kind: "open_data",
  licence: "Datos abiertos Renfe (data.renfe.com) — atribución",
  attribution: "Fuente: Renfe",
  frequency_minutes: 30,
  restrictions: "Consultar ≤ 1 vez cada 15-30 min.",
  enabled: true,
  last_reviewed: "2026-09-06",
};

export const RENFE_STATION_RE = /(castell[oó]|vila-?real|villarreal|borriana|burriana|benic[aà]ssim|orpesa|oropesa|almassora|almazora|moncofa|nules|xilxes|la vall|sagunt|val[eè]ncia|c-?6\b)/i;

interface RtTranslation { text: string; language?: string }
interface RtEntity {
  id: string;
  alert?: {
    active_period?: Array<{ start?: number; end?: number }>;
    informed_entity?: Array<{ route_id?: string; stop_id?: string; agency_id?: string }>;
    header_text?: { translation: RtTranslation[] };
    description_text?: { translation: RtTranslation[] };
    url?: { translation: RtTranslation[] };
  };
}
interface RtFeed { header?: { timestamp?: number }; entity?: RtEntity[] }

const pick = (t?: { translation: RtTranslation[] }) => t?.translation?.find((x) => !x.language || x.language.startsWith("es"))?.text ?? t?.translation?.[0]?.text ?? null;

export function createRenfeAlertsAdapter(): SourceAdapter<RtFeed, RtEntity, TransportAlert> {
  return {
    definition: RENFE_SOURCE,
    async fetch() {
      return fetchJson<RtFeed>(RENFE_SOURCE.url, { timeoutMs: 15000, minIntervalMs: 2000, revalidate: 0 });
    },
    parse(feed) {
      return (feed.entity ?? []).filter((e) => e.alert);
    },
    normalize(entities, ctx) {
      const now = ctx.now.toISOString();
      return entities
        .map((e) => {
          const title = pick(e.alert?.header_text) ?? "Aviso Renfe";
          const body = pick(e.alert?.description_text);
          const text = `${title} ${body ?? ""}`;
          if (!RENFE_STATION_RE.test(text)) return null;
          const period = e.alert?.active_period?.[0];
          const alert: TransportAlert = {
            id: `${RENFE_SOURCE.id}:${e.id}`,
            kind: "CERCANIAS",
            title: truncate(title, 160),
            body: body ? truncate(body, 800) : null,
            route_short_names: (text.match(/\bC-?\d{1,2}\b/gi) ?? []).map((s) => s.toUpperCase().replace("C", "C-").replace("--", "-")),
            valid_from: period?.start ? new Date(period.start * 1000).toISOString() : null,
            valid_until: period?.end ? new Date(period.end * 1000).toISOString() : null,
            published_at: null,
            source_id: RENFE_SOURCE.id,
            source_name: "Renfe",
            source_url: pick(e.alert?.url) ?? "https://www.renfe.com/es/es/cercanias/cercanias-valencia",
            source_external_id: e.id,
            scraped_at: now,
          };
          return alert;
        })
        .filter((a): a is TransportAlert => a !== null);
    },
    validate(items): ValidationOutcome<TransportAlert> {
      const valid: TransportAlert[] = [];
      const invalid: ValidationOutcome<TransportAlert>["invalid"] = [];
      for (const item of items) {
        const r = TransportAlertSchema.safeParse(item);
        if (r.success) valid.push(r.data);
        else invalid.push({ item, error: r.error.message });
      }
      return { valid, invalid };
    },
    save(items, ctx) {
      return ctx.sink.upsertTransportAlerts(items, RENFE_SOURCE.id);
    },
  };
}
