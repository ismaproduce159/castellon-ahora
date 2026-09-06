import { fetchBuffer } from "@/lib/http";
import type { SourceDefinition } from "@/lib/schemas";
import { parseGtfsZip, type ParsedGtfsFeed } from "./gtfs/parse";
import { SourceUnavailableError, type SourceAdapter, type ValidationOutcome } from "./types";

/**
 * GTFS del autobús urbano de Castelló (TUCS).
 * Fuente oficial localizada (2026-09-06): Punto de Acceso Nacional, conjunto 1374 (fichero GTFS 1572)
 * «Autobús urbano de Castellón de la Plana», publicado por el Ajuntament de Castelló
 * (21 rutas, 295 paradas, licencia libre y gratuita). La descarga exige cuenta en el NAP:
 * con NAP_API_KEY se descarga solo (cabecera ApiKey); alternativamente URBAN_GTFS_URL puede
 * apuntar a cualquier zip GTFS accesible (p. ej. una copia subida a nuestro Storage).
 */
// El conjunto de datos del NAP es el 1374; el fichero GTFS-ZIP dentro de él es el 1572 (/api/Fichero/1374 → ficherosDto[0].ficheroId)
export const NAP_URBAN_FILE_ID = process.env.NAP_URBAN_FILE_ID || "1572";
export const NAP_DOWNLOAD_URL = `https://nap.transportes.gob.es/api/Fichero/download/${NAP_URBAN_FILE_ID}`;

/** URL y cabeceras efectivas para descargar el GTFS urbano; null si no hay nada configurado. */
export function urbanGtfsRequest(): { url: string; headers: Record<string, string> } | null {
  const explicit = process.env.URBAN_GTFS_URL?.trim();
  const apiKey = process.env.NAP_API_KEY?.trim();
  if (explicit) return { url: explicit, headers: apiKey && /nap\.transportes\.gob\.es/.test(explicit) ? { ApiKey: apiKey, "X-Api-Key": apiKey } : {} };
  if (apiKey) return { url: NAP_DOWNLOAD_URL, headers: { ApiKey: apiKey, "X-Api-Key": apiKey } };
  return null;
}
export const URBAN_GTFS_SOURCE: SourceDefinition = {
  id: "gtfs_urban",
  name: "GTFS autobús urbano Castelló (TUCS)",
  owner: "TUCS / Ajuntament de Castelló",
  url: "https://nap.transportes.gob.es/Files/Detail/1374",
  kind: "gtfs",
  licence: "NAP: «Licence and Free of charge» — titular Ajuntament de Castelló de la Plana",
  attribution: "Fuente: Ajuntament de Castelló / TUCS (vía NAP)",
  frequency_minutes: 1440,
  restrictions: "Descarga con cuenta del NAP (NAP_API_KEY) o URL alternativa (URBAN_GTFS_URL). Una descarga diaria.",
  enabled: true,
  optional: true,
  last_reviewed: "2026-09-06",
};

export function createUrbanGtfsAdapter(options: { url?: string; includeShapes?: boolean } = {}): SourceAdapter<Uint8Array, ParsedGtfsFeed, ParsedGtfsFeed> {
  return {
    definition: URBAN_GTFS_SOURCE,
    async fetch(ctx) {
      const req = options.url ? { url: options.url, headers: {} } : urbanGtfsRequest();
      if (!req) throw new SourceUnavailableError(URBAN_GTFS_SOURCE.id, "Sin NAP_API_KEY ni URBAN_GTFS_URL: el GTFS urbano está en el NAP (fichero 1374) y requiere cuenta (ver docs/data-sources.md)");
      ctx.log.info("gtfs.urban.download", { url: req.url.replace(/\?.*$/, ""), auth: Boolean(req.headers.ApiKey) });
      return fetchBuffer(req.url, { timeoutMs: 180000, retries: 1, headers: req.headers });
    },
    parse(zip, ctx) {
      const feed = parseGtfsZip(zip, {
        feedId: "urban",
        sourceUrl: options.url ?? urbanGtfsRequest()?.url ?? "",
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
