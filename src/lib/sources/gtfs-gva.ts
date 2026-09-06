import { fetchBuffer } from "@/lib/http";
import type { SourceDefinition, TransportKind } from "@/lib/schemas";
import { parseGtfsZip, type GtfsAgency, type GtfsRoute, type ParsedGtfsFeed } from "./gtfs/parse";
import type { SourceAdapter, ValidationOutcome } from "./types";

/**
 * GTFS de la Generalitat Valenciana (dadesobertes.gva.es), dataset
 * "Itinerarios y horarios de los servicios de transporte público interurbano en
 * autobús (excluida la zona metropolitana de Valencia)". Licencia CC-BY.
 * Incluye el TRAM de Castelló (agency 5999: T1 UJI–Grau, T2 UJI–Grau–Platja, T3 Grau–Serradal)
 * y los interurbanos de la provincia (HICID, Autos Mediterráneo, HIFE, Furió…).
 * Actualización diaria por parte de la GVA.
 */
export const GVA_GTFS_SOURCE: SourceDefinition = {
  id: "gtfs_gva",
  name: "GVA Open Data — GTFS interurbano + TRAM Castelló",
  owner: "Generalitat Valenciana (Conselleria de Medi Ambient, Infraestructures i Territori)",
  url: "https://dadesobertes.gva.es/es/dataset/tra-hyr-atmv-horaris-i-rutes",
  kind: "gtfs",
  licence: "Creative Commons Attribution (CC-BY)",
  attribution: "Fuente: Generalitat Valenciana — Dades Obertes",
  frequency_minutes: 1440,
  restrictions: "Fichero zip de ~14 MB: descargar una vez al día.",
  enabled: true,
  last_reviewed: "2026-09-06",
};

export const TRAM_AGENCY_ID = "5999";

/** URL vigente del zip (dataset CKAN de la GVA). Configurable por GVA_GTFS_URL. */
export const DEFAULT_GVA_GTFS_URL = "https://dadesobertes.gva.es/dataset/2f380ffd-b389-4ff4-9f7c-be92b30fbf28/resource/3c8a2e6b-5b5e-49f5-872f-5f33fcd52547/download/gtfs.zip";

function resolveUrl(explicit?: string): string {
  return explicit || process.env.GVA_GTFS_URL || DEFAULT_GVA_GTFS_URL;
}

/** Municipios del área de Castelló relevantes para el MVP; preparado para ampliar a toda la provincia. */
export const RELEVANT_MUNICIPALITY_RE = /(castell[oó] de la plana|\bgrau\b|\bgrao\b|benic[aà]ssim|almassora|almazora|borriol|vila-real|villarreal|borriana|burriana|orpesa|oropesa|serradal)/i;
const EXCLUDE_RE = /(castell[oó] de rugat|castellnovo|castellfort)/i;

export function isRelevantGvaRoute(route: GtfsRoute, agency: GtfsAgency | undefined): boolean {
  if (route.agency_id === TRAM_AGENCY_ID) return true;
  const text = `${route.route_long_name} ${route.route_short_name} ${agency?.agency_name ?? ""}`;
  return RELEVANT_MUNICIPALITY_RE.test(text) && !EXCLUDE_RE.test(route.route_long_name);
}

export function gvaKindResolver(agencyId: string, route: GtfsRoute): TransportKind {
  if (agencyId === TRAM_AGENCY_ID) return "TRAM";
  if (route.route_type === 0 || route.route_type === 1) return "TRAM";
  if (route.route_type === 2) return "CERCANIAS";
  return "INTERURBANO";
}

export function createGvaGtfsAdapter(options: { url?: string; includeShapes?: boolean } = {}): SourceAdapter<Uint8Array, ParsedGtfsFeed, ParsedGtfsFeed> {
  return {
    definition: GVA_GTFS_SOURCE,
    async fetch(ctx) {
      const url = resolveUrl(options.url);
      ctx.log.info("gtfs.gva.download", { url });
      return fetchBuffer(url, { timeoutMs: 180000, retries: 1, minIntervalMs: 2000 });
    },
    parse(zip, ctx) {
      const feed = parseGtfsZip(zip, {
        feedId: "gva",
        sourceUrl: resolveUrl(options.url),
        kindResolver: gvaKindResolver,
        routeFilter: isRelevantGvaRoute,
        includeShapes: options.includeShapes ?? false,
        fetchedAt: ctx.now,
      });
      ctx.log.info("gtfs.gva.parsed", { agencies: feed.agencies.length, routes: feed.routes.length, stops: feed.stops.length, trips: feed.trips.length, stop_times: feed.stop_times.length });
      return [feed];
    },
    normalize(feeds) {
      return feeds;
    },
    validate(feeds): ValidationOutcome<ParsedGtfsFeed> {
      const invalid: ValidationOutcome<ParsedGtfsFeed>["invalid"] = [];
      const valid = feeds.filter((f) => {
        const ok = f.routes.length > 0 && f.stops.length > 0 && f.stop_times.length > 0;
        if (!ok) invalid.push({ item: { routes: f.routes.length, stops: f.stops.length }, error: "Feed vacío tras filtrar" });
        return ok;
      });
      return { valid, invalid };
    },
    async save(feeds, ctx) {
      let created = 0;
      let updated = 0;
      let unchanged = 0;
      for (const f of feeds) {
        const r = await ctx.sink.upsertTransportFeed(f);
        created += r.created;
        updated += r.updated;
        unchanged += r.unchanged;
      }
      return { created, updated, unchanged };
    },
  };
}
