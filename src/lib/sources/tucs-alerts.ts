import { fetchJson } from "@/lib/http";
import { TransportAlertSchema, type SourceDefinition, type TransportAlert } from "@/lib/schemas";
import { htmlToText, stableHash, truncate } from "@/lib/text";
import type { SourceAdapter, ValidationOutcome } from "./types";

/**
 * TUCS (Transporte Urbano de Castelló) — avisos e incidencias.
 * La web es WordPress y expone la REST API pública (/wp-json/wp/v2/posts, categoría
 * "Avisos" id 54 e "Incidencias" id 67). No se ha encontrado endpoint de tiempo real
 * autorizado, por lo que no se hace scraping de llegadas.
 */
export const TUCS_ALERTS_SOURCE: SourceDefinition = {
  id: "tucs_alerts",
  name: "TUCS — Avisos e incidencias",
  owner: "TUCS / Ajuntament de Castelló (HICID)",
  url: "https://www.tucs.es/wp-json/wp/v2/posts?categories=54,67",
  kind: "api",
  licence: "Información de servicio público. Se muestra título, fecha y resumen con enlace.",
  attribution: "Fuente: TUCS",
  frequency_minutes: 30,
  restrictions: "El sitio devuelve 503 intermitentes; reintentos limitados. Máx. 1 req/s.",
  enabled: true,
  last_reviewed: "2026-09-06",
};

export interface TucsPost {
  id: number;
  date: string;
  modified?: string;
  slug: string;
  link: string;
  title: { rendered: string };
  excerpt?: { rendered: string };
  content?: { rendered: string };
  categories: number[];
}

const LINE_RE = /\bL\s?(\d{1,2}[A-Z]?)\b/g;

export function extractLines(text: string): string[] {
  const lines = new Set<string>();
  for (const m of text.matchAll(LINE_RE)) lines.add(`L${m[1]}`);
  return [...lines].sort();
}

/** "06/09/2026 L4: Trofeo..." → fecha de validez del aviso */
export function extractValidDate(title: string): string | null {
  const m = title.match(/(\d{2})\/(\d{2})\/(\d{4})/);
  return m ? `${m[3]}-${m[2]}-${m[1]}` : null;
}

export function createTucsAlertsAdapter(): SourceAdapter<TucsPost[], TucsPost, TransportAlert> {
  return {
    definition: TUCS_ALERTS_SOURCE,
    async fetch() {
      const url = "https://www.tucs.es/wp-json/wp/v2/posts?categories=54,67&per_page=20&_fields=id,date,modified,slug,link,title,excerpt,categories";
      const posts = await fetchJson<TucsPost[]>(url, { timeoutMs: 15000, retries: 2, minIntervalMs: 1000, revalidate: 0 });
      if (!Array.isArray(posts)) throw new Error("Respuesta inesperada de TUCS");
      return posts;
    },
    parse(posts) {
      return posts;
    },
    normalize(posts, ctx) {
      const now = ctx.now.toISOString();
      return posts.map((p) => {
        const title = htmlToText(p.title.rendered);
        const body = htmlToText(p.excerpt?.rendered ?? p.content?.rendered ?? "");
        const validDate = extractValidDate(title);
        const alert: TransportAlert = {
          id: `${TUCS_ALERTS_SOURCE.id}:${p.id}`,
          kind: "URBANO",
          title,
          body: body ? truncate(body, 600) : null,
          route_short_names: extractLines(`${title} ${body}`),
          valid_from: validDate ? `${validDate}T00:00:00+02:00` : new Date(p.date).toISOString(),
          valid_until: validDate ? `${validDate}T23:59:59+02:00` : null,
          published_at: new Date(p.date).toISOString(),
          source_id: TUCS_ALERTS_SOURCE.id,
          source_name: "TUCS",
          source_url: p.link,
          source_external_id: String(p.id),
          scraped_at: now,
        };
        return alert;
      });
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
      return ctx.sink.upsertTransportAlerts(items, TUCS_ALERTS_SOURCE.id);
    },
  };
}

export const tucsHash = (a: TransportAlert) => stableHash({ ...a, scraped_at: null });
