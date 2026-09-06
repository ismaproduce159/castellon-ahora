import * as cheerio from "cheerio";
import { fetchWithPolicy } from "@/lib/http";
import { isInsideCastellonBbox, parseLatLng } from "@/lib/geo";
import { EventSchema, mapEventCategory, type Event, type SourceDefinition } from "@/lib/schemas";
import { htmlToText, slugify, stableHash, truncate } from "@/lib/text";
import { parseSpanishDate } from "@/lib/time";
import { SourceUnavailableError, type SourceAdapter, type ValidationOutcome } from "./types";

/**
 * Agenda oficial del Ayuntamiento (agenda.castello.es/listado.php).
 *
 * Estado comprobado el 2026-09-06:
 *  - https://agenda.castello.es → certificado TLS inválido (no coincide el nombre).
 *  - http://agenda.castello.es/listado.php?lang=es → HTTP 200 con cuerpo vacío (0 bytes).
 *  - https://www.castello.es/es/agenda-cultural-enlace redirige a una página de
 *    navegación sin eventos.
 * La estructura HTML real del listado no ha podido inspeccionarse, por lo que este
 * adaptador NO asume selectores concretos: si la fuente vuelve a responder, intenta
 * extraer eventos a partir de JSON-LD (schema.org/Event) y de un endpoint JSON
 * homónimo, y en caso contrario registra un aviso para revisión manual.
 * Mientras tanto los eventos oficiales proceden de Castelló Turismo (adaptador
 * `castello_tourism_agenda`, también municipal).
 */
export const CASTELLO_AGENDA_SOURCE: SourceDefinition = {
  id: "castello_agenda",
  name: "Ayuntamiento de Castelló — Agenda (agenda.castello.es)",
  owner: "Ajuntament de Castelló de la Plana",
  url: "https://agenda.castello.es/listado.php?lang=es",
  kind: "html",
  licence: "Información pública municipal",
  attribution: "Fuente: Ayuntamiento de Castelló",
  frequency_minutes: 120,
  restrictions: "Fuente caída/sin TLS válido en la fecha de revisión. Pendiente de inspección de estructura.",
  enabled: true,
  optional: true,
  last_reviewed: "2026-09-06",
};

interface JsonLdEvent {
  "@type"?: string | string[];
  name?: string;
  description?: string;
  startDate?: string;
  endDate?: string;
  url?: string;
  image?: string | string[] | { url?: string };
  location?: { name?: string; address?: string | { streetAddress?: string; addressLocality?: string }; geo?: { latitude?: number | string; longitude?: number | string } };
  offers?: { price?: string | number; url?: string } | Array<{ price?: string | number; url?: string }>;
  eventAttendanceMode?: string;
  "@id"?: string;
}

export interface AgendaRaw { html: string; url: string }

/** Extrae eventos schema.org/Event de bloques JSON-LD. Exportado para tests. */
export function extractJsonLdEvents(html: string): JsonLdEvent[] {
  const $ = cheerio.load(html);
  const out: JsonLdEvent[] = [];
  $('script[type="application/ld+json"]').each((_, el) => {
    try {
      const data = JSON.parse($(el).text());
      const nodes: unknown[] = Array.isArray(data) ? data : data["@graph"] ? data["@graph"] : [data];
      for (const n of nodes) {
        const t = (n as JsonLdEvent)["@type"];
        const types = Array.isArray(t) ? t : [t];
        if (types.some((x) => typeof x === "string" && /Event$/.test(x))) out.push(n as JsonLdEvent);
      }
    } catch {
      /* JSON-LD malformado: ignorar */
    }
  });
  return out;
}

export function createCastelloAgendaAdapter(): SourceAdapter<AgendaRaw, JsonLdEvent, Event> {
  return {
    definition: CASTELLO_AGENDA_SOURCE,
    async fetch() {
      const candidates = ["https://agenda.castello.es/listado.php?lang=es", "http://agenda.castello.es/listado.php?lang=es"];
      const problems: string[] = [];
      for (const url of candidates) {
        try {
          const res = await fetchWithPolicy(url, { timeoutMs: 15000, retries: 0, minIntervalMs: 1500, revalidate: 0 });
          const html = await res.text();
          if (!res.ok) {
            problems.push(`${url} → HTTP ${res.status}`);
            continue;
          }
          if (html.trim().length < 200 || /no dispone de certificado SSL/i.test(html)) {
            problems.push(`${url} → respuesta vacía o página de error del servidor`);
            continue;
          }
          return { html, url };
        } catch (err) {
          problems.push(`${url} → ${err instanceof Error ? err.message : String(err)}`);
        }
      }
      throw new SourceUnavailableError(CASTELLO_AGENDA_SOURCE.id, `agenda.castello.es no disponible: ${problems.join(" | ")}`);
    },
    parse(raw, ctx) {
      const events = extractJsonLdEvents(raw.html);
      if (events.length === 0) ctx.warnings.push("agenda.castello.es responde pero no expone JSON-LD de eventos: requiere inspección manual de la estructura HTML antes de implementar un parser específico.");
      return events;
    },
    normalize(items, ctx) {
      const now = ctx.now.toISOString();
      const seen = new Map<string, Event>();
      for (const e of items) {
        const start = parseSpanishDate(e.startDate ?? "");
        if (!e.name || !start) continue;
        const geo = e.location?.geo ? parseLatLng(e.location.geo.latitude, e.location.geo.longitude) : null;
        const addr = typeof e.location?.address === "string" ? e.location.address : e.location?.address?.streetAddress ?? null;
        const offer = Array.isArray(e.offers) ? e.offers[0] : e.offers;
        const image = typeof e.image === "string" ? e.image : Array.isArray(e.image) ? e.image[0] : e.image?.url ?? null;
        const description = e.description ? htmlToText(e.description) : null;
        const ev: Event = {
          id: `${CASTELLO_AGENDA_SOURCE.id}:${e["@id"] ?? e.url ?? slugify(`${e.name}-${start}`)}`,
          slug: slugify(`${e.name}-${start}`),
          title: htmlToText(e.name),
          description,
          short_description: description ? truncate(description, 180) : null,
          start_date: start,
          end_date: parseSpanishDate(e.endDate ?? ""),
          start_time: e.startDate?.match(/T(\d{2}:\d{2})/)?.[1] ?? null,
          end_time: e.endDate?.match(/T(\d{2}:\d{2})/)?.[1] ?? null,
          venue: e.location?.name ?? null,
          address: addr,
          latitude: geo && isInsideCastellonBbox(geo) ? geo.latitude : null,
          longitude: geo && isInsideCastellonBbox(geo) ? geo.longitude : null,
          category: mapEventCategory(e.name),
          price: offer?.price != null ? String(offer.price) : null,
          is_free: offer?.price === 0 || offer?.price === "0",
          ticket_url: offer?.url ?? null,
          image_url: image ?? null,
          language: "es",
          official_source: true,
          featured: false,
          status: "PUBLISHED",
          source_id: CASTELLO_AGENDA_SOURCE.id,
          source_name: "Ayuntamiento de Castelló",
          source_url: e.url ?? CASTELLO_AGENDA_SOURCE.url,
          source_external_id: e["@id"] ?? e.url ?? null,
          source_hash: null,
          scraped_at: now,
          source_updated_at: null,
        };
        ev.source_hash = stableHash({ ...ev, scraped_at: null, source_hash: null });
        const key = `${slugify(ev.title)}|${ev.start_date}`;
        if (!seen.has(key)) seen.set(key, ev);
      }
      return [...seen.values()];
    },
    validate(items): ValidationOutcome<Event> {
      const valid: Event[] = [];
      const invalid: ValidationOutcome<Event>["invalid"] = [];
      for (const item of items) {
        const r = EventSchema.safeParse(item);
        if (r.success) valid.push(r.data);
        else invalid.push({ item, error: r.error.message });
      }
      return { valid, invalid };
    },
    save(items, ctx) {
      return ctx.sink.upsertEvents(items, CASTELLO_AGENDA_SOURCE.id);
    },
  };
}
