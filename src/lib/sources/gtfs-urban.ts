import { fetchBuffer } from "@/lib/http";
import type { SourceDefinition } from "@/lib/schemas";
import { parseGtfsZip, type ParsedGtfsFeed } from "./gtfs/parse";
import { SourceUnavailableError, type SourceAdapter, type ValidationOutcome } from "./types";

/**
 * GTFS del autobús urbano de Castelló (TUCS).
 * Estado (2026-09-06): no se ha localizado un feed público sin registro en
 * datos.gob.es, dadesobertes.gva.es ni castello.es. El Punto de Acceso Nacional
 * (nap.transportes.gob.es) exige API key gratuita. La URL del zip se configura en
 * URBAN_GTFS_URL; hasta entonces la fuente se marca como no disponible y el resto
 * del transporte (TRAM + interurbano) funciona con el GTFS de la GVA.
 */
export const URBAN_GTFS_SOURCE: SourceDefinition = {
  id: "gtfs_urban",
  name: "GTFS autobús urbano Castelló (TUCS)",
  owner: "TUCS / Ajuntament de Castelló",
  url: "https://nap.transportes.gob.es/",
  kind: "gtfs",
  licence: "Según condiciones del NAP / titular del feed",
  attribution: "Fuente: TUCS",
  frequency_minutes: 1440,
  restrictions: "Requiere URL configurada (URBAN_GTFS_URL). No asumir URL permanente.",
  enabled: true,
  optional: true,
  last_reviewed: "2026-09-06",
};

export function createUrbanGtfsAdapter(options: { url?: string; includeShapes?: boolean } = {}): SourceAdapter<Uint8Array, ParsedGtfsFeed, ParsedGtfsFeed> {
  return {
    definition: URBAN_GTFS_SOURCE,
    async fetch() {
      const url = options.url ?? process.env.URBAN_GTFS_URL;
      if (!url) throw new SourceUnavailableError(URBAN_GTFS_SOURCE.id, "URBAN_GTFS_URL no configurada: no existe feed GTFS urbano público sin registro (ver docs/data-sources.md)");
      return fetchBuffer(url, { timeoutMs: 180000, retries: 1 });
    },
    parse(zip, ctx) {
      const feed = parseGtfsZip(zip, {
        feedId: "urban",
        sourceUrl: options.url ?? process.env.URBAN_GTFS_URL ?? "",
        kindResolver: () => "URBANO",
        includeShapes: options.includeShapes ?? false,
        fetchedAt: ctx.now,
      });
      return [feed];
    },
    normalize(feeds) {
      return feeds;
    },
    validate(feeds): ValidationOutcome<ParsedGtfsFeed> {
      const invalid: ValidationOutcome<ParsedGtfsFeed>["invalid"] = [];
      const valid = feeds.filter((f) => {
        const ok = f.routes.length > 0 && f.stops.length > 0;
        if (!ok) invalid.push({ item: {}, error: "Feed urbano vacío" });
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
