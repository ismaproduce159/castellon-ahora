import * as cheerio from "cheerio";
import { fetchJson, fetchText } from "@/lib/http";
import { isInsideCastellonBbox, parseLatLng } from "@/lib/geo";
import { EventSchema, mapEventCategory, type Event, type SourceDefinition } from "@/lib/schemas";
import { htmlToText, slugify, stableHash, truncate } from "@/lib/text";
import { parseSpanishDate } from "@/lib/time";
import type { SourceAdapter, SyncContext, UpsertResult, ValidationOutcome } from "./types";

/**
 * Castelló Turismo (Patronato Municipal de Turismo, Ayuntamiento de Castelló).
 * Fuente oficial. Se usa la WordPress REST API (custom post type `agenda`) para
 * el listado y la página HTML de cada evento para fechas, lugar y coordenadas,
 * ya que esos campos no se exponen en la API.
 */
export const CASTELLO_TOURISM_SOURCE: SourceDefinition = {
  id: "castello_tourism_agenda",
  name: "Castelló Turismo — Agenda",
  owner: "Patronato Municipal de Turismo de Castelló (Ayuntamiento)",
  url: "https://castellonturismo.org/wp-json/wp/v2/agenda",
  kind: "api",
  licence: "Contenido oficial municipal; se muestra título, datos factuales y resumen con enlace a la fuente. robots.txt: search=yes, ai-train=no.",
  attribution: "Fuente: Castelló Turismo",
  frequency_minutes: 120,
  restrictions: "No republicar textos completos ni imágenes sin autorización. Mostrar imagen solo enlazando al recurso oficial.",
  enabled: true,
  last_reviewed: "2026-09-06",
};

const BASE = "https://castellonturismo.org";

export interface TourismListItem {
  id: number;
  slug: string;
  link: string;
  title: { rendered: string };
  date: string;
  modified: string;
  featured_media?: number;
  _embedded?: { "wp:featuredmedia"?: Array<{ source_url?: string; media_details?: { sizes?: Record<string, { source_url: string }> } }> };
}

export interface TourismParsedEvent {
  external_id: string;
  slug: string;
  title: string;
  link: string;
  modified: string;
  image_url: string | null;
  category: string | null;
  start_date: string | null;
  end_date: string | null;
  venue: string | null;
  address: string | null;
  latitude: number | null;
  longitude: number | null;
  description: string | null;
}

export interface TourismAdapterOptions {
  /** Límite de páginas de detalle a consultar por ejecución (modo desarrollo). */
  maxDetailPages?: number;
  /** Intervalo mínimo entre peticiones al host. */
  minIntervalMs?: number;
}

/** Extrae los campos del HTML de un evento. Exportado para tests con fixtures. */
export function parseTourismEventHtml(html: string): Omit<TourismParsedEvent, "external_id" | "slug" | "link" | "modified" | "image_url" | "title"> & { title: string | null } {
  const $ = cheerio.load(html);
  const ics = $(".agenda-ics-download").first();
  const start = parseSpanishDate(ics.attr("data-fecha-inicio")) ?? null;
  const end = parseSpanishDate(ics.attr("data-fecha-final")) ?? null;
  const address = ics.attr("data-ubicacion")?.trim() || null;

  let venue: string | null = null;
  let addressFromMeta: string | null = null;
  let datesText: string | null = null;
  $(".agenda-bento-meta-text").each((_, el) => {
    const label = $(el).find("strong").first().text().trim().toLowerCase();
    if (label.startsWith("ubicaci")) {
      venue = $(el).find("span").first().text().trim() || null;
      addressFromMeta = $(el).find("small").first().text().trim() || null;
    } else if (label.startsWith("fecha")) {
      datesText = $(el).find("span").first().text().trim() || null;
    }
  });
  let startDate = start;
  let endDate = end;
  if (!startDate && datesText) {
    const [a, b] = (datesText as string).split(/\s*-\s*/);
    startDate = parseSpanishDate(a);
    endDate = parseSpanishDate(b ?? a);
  }

  const mapHref = $(".agenda-bento-map-btn").attr("href") ?? "";
  const coords = mapHref.match(/query=(-?\d+\.\d+),(-?\d+\.\d+)/);
  const latlng = coords ? parseLatLng(coords[1], coords[2]) : null;

  const descHtml = $(".agenda-bento-text-content").first().html();
  const description = descHtml ? htmlToText(descHtml) : null;
  const category = $(".agenda-bento-badge").first().text().trim() || null;
  const title = $(".agenda-bento-title").first().text().trim() || null;

  return {
    title,
    category,
    start_date: startDate,
    end_date: endDate,
    venue,
    address: address ?? addressFromMeta,
    latitude: latlng?.latitude ?? null,
    longitude: latlng?.longitude ?? null,
    description,
  };
}

export function createCastelloTourismAdapter(options: TourismAdapterOptions = {}): SourceAdapter<TourismListItem[], TourismParsedEvent, Event> {
  const minIntervalMs = options.minIntervalMs ?? 600;
  return {
    definition: CASTELLO_TOURISM_SOURCE,

    async fetch(ctx) {
      const url = `${BASE}/wp-json/wp/v2/agenda?per_page=100&_embed=wp:featuredmedia&_fields=id,slug,link,title,date,modified,featured_media,_links,_embedded`;
      const items = await fetchJson<TourismListItem[]>(url, { timeoutMs: 20000, minIntervalMs, revalidate: 0 });
      if (!Array.isArray(items)) throw new Error("Respuesta inesperada de la API de Castelló Turismo");
      ctx.log.info("tourism.list", { count: items.length });
      return items;
    },

    async parse(items, ctx) {
      const limited = options.maxDetailPages ? items.slice(0, options.maxDetailPages) : items;
      const out: TourismParsedEvent[] = [];
      for (const item of limited) {
        const image =
          item._embedded?.["wp:featuredmedia"]?.[0]?.media_details?.sizes?.large?.source_url ??
          item._embedded?.["wp:featuredmedia"]?.[0]?.source_url ??
          null;
        try {
          const html = await fetchText(item.link, { timeoutMs: 20000, minIntervalMs, revalidate: 0 });
          const parsed = parseTourismEventHtml(html);
          out.push({
            external_id: String(item.id),
            slug: item.slug,
            link: item.link,
            modified: item.modified,
            image_url: image,
            title: parsed.title ?? htmlToText(item.title.rendered),
            category: parsed.category,
            start_date: parsed.start_date,
            end_date: parsed.end_date,
            venue: parsed.venue,
            address: parsed.address,
            latitude: parsed.latitude,
            longitude: parsed.longitude,
            description: parsed.description,
          });
        } catch (err) {
          ctx.warnings.push(`No se pudo leer el detalle de ${item.link}: ${err instanceof Error ? err.message : String(err)}`);
        }
      }
      return out;
    },

    normalize(parsed, ctx) {
      const now = ctx.now.toISOString();
      const seen = new Map<string, Event>();
      for (const p of parsed) {
        if (!p.start_date) continue;
        const coordsOk = p.latitude !== null && p.longitude !== null && isInsideCastellonBbox({ latitude: p.latitude, longitude: p.longitude });
        const text = `${p.title} ${p.description ?? ""}`.toLowerCase();
        const isFree = /gratuit|gratis|entrada libre|acceso libre/.test(text);
        const priceMatch = p.description?.match(/(\d+(?:[.,]\d+)?)\s?€/);
        const candidate: Event = {
          id: `${CASTELLO_TOURISM_SOURCE.id}:${p.external_id}`,
          slug: slugify(`${p.slug}-${p.start_date}`),
          title: p.title,
          description: p.description,
          short_description: p.description ? truncate(p.description, 180) : null,
          start_date: p.start_date,
          end_date: p.end_date && p.end_date >= p.start_date ? p.end_date : null,
          start_time: null,
          end_time: null,
          venue: p.venue,
          address: p.address,
          latitude: coordsOk ? p.latitude : null,
          longitude: coordsOk ? p.longitude : null,
          category: mapEventCategory(p.category),
          price: isFree ? "Gratis" : priceMatch ? `${priceMatch[1]} €` : null,
          is_free: isFree,
          ticket_url: null,
          image_url: p.image_url,
          language: "es",
          official_source: true,
          featured: false,
          status: "PUBLISHED",
          source_id: CASTELLO_TOURISM_SOURCE.id,
          source_name: "Castelló Turismo",
          source_url: p.link,
          source_external_id: p.external_id,
          source_hash: null,
          scraped_at: now,
          source_updated_at: p.modified ? new Date(p.modified).toISOString() : null,
        };
        candidate.source_hash = stableHash({ ...candidate, scraped_at: null, source_hash: null });
        // Deduplicación: mismo título + fecha de inicio (misma consulta o distinta)
        const key = `${slugify(candidate.title)}|${candidate.start_date}`;
        if (!seen.has(key)) seen.set(key, candidate);
      }
      return [...seen.values()];
    },

    validate(items): ValidationOutcome<Event> {
      const valid: Event[] = [];
      const invalid: ValidationOutcome<Event>["invalid"] = [];
      for (const item of items) {
        const r = EventSchema.safeParse(item);
        if (r.success) valid.push(r.data);
        else invalid.push({ item, error: r.error.issues.map((i) => `${i.path.join(".")}: ${i.message}`).join("; ") });
      }
      return { valid, invalid };
    },

    async save(items, ctx: SyncContext): Promise<UpsertResult> {
      return ctx.sink.upsertEvents(items, CASTELLO_TOURISM_SOURCE.id);
    },
  };
}
