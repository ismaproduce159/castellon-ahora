import { fetchBuffer } from "@/lib/http";
import type { SourceDefinition } from "@/lib/schemas";
import { parseGtfsZip, type GtfsRoute, type ParsedGtfsFeed } from "./gtfs/parse";
import type { SourceAdapter, ValidationOutcome } from "./types";

/**
 * GTFS estático de Renfe Cercanías (data.renfe.com, dataset «horarios-cercanias»).
 * Se filtra la línea C6 València Nord – Castelló de la Plana (y cualquier ruta que
 * nombre estaciones de la provincia). Actualización diaria por Renfe.
 */
export const RENFE_GTFS_SOURCE: SourceDefinition = {
  id: "gtfs_renfe",
  name: "Renfe — GTFS Cercanías (C6 València–Castelló)",
  owner: "Renfe Viajeros (data.renfe.com)",
  url: "https://data.renfe.com/dataset/horarios-cercanias",
  kind: "gtfs",
  licence: "Datos abiertos Renfe — atribución",
  attribution: "Fuente: Renfe",
  frequency_minutes: 1440,
  restrictions: "Zip de ~16 MB con todos los núcleos: descargar una vez al día y filtrar.",
  enabled: true,
  last_reviewed: "2026-09-06",
};

export const DEFAULT_RENFE_GTFS_URL = "https://ssl.renfe.com/ftransit/Fichero_CER_FOMENTO/fomento_transit.zip";
const RELEVANT_RE = /(castell[oó]|benic[aà]ssim|orpesa|oropesa|vila-?real|almassora|burriana|borriana|nules|moncofa|xilxes)/i;

/**
 * Solo rutas cuyo nombre cite estaciones de la provincia. No basta con el nombre corto: en el GTFS
 * nacional de Renfe hay una «C6» en cada núcleo (Asturias: Oviedo – L'Infiestu, etc.).
 */
export function isRelevantRenfeRoute(route: GtfsRoute): boolean {
  return RELEVANT_RE.test(route.route_long_name);
}

export function createRenfeGtfsAdapter(options: { url?: string } = {}): SourceAdapter<Uint8Array, ParsedGtfsFeed, ParsedGtfsFeed> {
  const url = () => options.url || process.env.RENFE_GTFS_URL || DEFAULT_RENFE_GTFS_URL;
  return {
    definition: RENFE_GTFS_SOURCE,
    async fetch(ctx) {
      ctx.log.info("gtfs.renfe.download", { url: url() });
      return fetchBuffer(url(), { timeoutMs: 240000, retries: 1, minIntervalMs: 2000 });
    },
    parse(zip, ctx) {
      const feed = parseGtfsZip(zip, { feedId: "renfe", sourceUrl: url(), kindResolver: () => "CERCANIAS", routeFilter: (r) => isRelevantRenfeRoute(r), includeShapes: false, fetchedAt: ctx.now });
      // Nombres de estación con municipio para la búsqueda de paradas
      for (const s of feed.stops) if (!/\[/.test(s.stop_name)) s.stop_name = `${s.stop_name} [Renfe]`;
      ctx.log.info("gtfs.renfe.parsed", { routes: feed.routes.length, stops: feed.stops.length, trips: feed.trips.length, stop_times: feed.stop_times.length });
      return [feed];
    },
    normalize(feeds) {
      return feeds;
    },
    validate(feeds): ValidationOutcome<ParsedGtfsFeed> {
      const invalid: ValidationOutcome<ParsedGtfsFeed>["invalid"] = [];
      const valid = feeds.filter((f) => {
        const ok = f.routes.length > 0 && f.stops.length > 0 && f.stop_times.length > 0;
        if (!ok) invalid.push({ item: { routes: f.routes.length }, error: "Feed de Renfe vacío tras filtrar" });
        return ok;
      });
      return { valid, invalid };
    },
    async save(feeds, ctx) {
      let created = 0;
      for (const f of feeds) created += (await ctx.sink.upsertTransportFeed(f)).created;
      return { created, updated: 0, unchanged: 0 };
    },
  };
}
