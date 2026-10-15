import { RENTAL_ZONES, CURATED_PLACES } from "@/lib/data/seed-demo";
import { distanceMeters } from "@/lib/geo";
import { fetchWithPolicy } from "@/lib/http";
import { PlaceSchema, type Place, type PlaceCategorySlug, type SourceDefinition } from "@/lib/schemas";
import { normalizeForSearch, slugify, stableHash } from "@/lib/text";
import type { SourceAdapter, ValidationOutcome } from "./types";

/**
 * Directorio local desde OpenStreetMap (Overpass API). Datos abiertos ODbL con atribución
 * «© OpenStreetMap contributors». Solo elementos con nombre dentro del término municipal.
 * No sustituye la verificación del negocio: `verified=false`, `source_type=open_data`.
 */
export const OSM_PLACES_SOURCE: SourceDefinition = {
  id: "osm_places",
  name: "OpenStreetMap — Directorio local (Overpass)",
  owner: "OpenStreetMap contributors",
  url: "https://overpass-api.de/api/interpreter",
  kind: "open_data",
  licence: "ODbL 1.0 — © OpenStreetMap contributors",
  attribution: "© OpenStreetMap contributors",
  frequency_minutes: 7 * 24 * 60,
  restrictions: "Uso justo de Overpass (≤ 1 consulta/semana, timeout 90 s, mirrors de respaldo). Los negocios pueden reclamar y corregir su ficha.",
  /** Enriquecimiento semanal: los mirrors públicos de Overpass caen a menudo y el directorio ya está cargado; no degrada el estado global. */
  optional: true,
  enabled: true,
  last_reviewed: "2026-09-06",
};

/** Caja del término municipal (excluye centros de Almassora, Vila-real y Benicàssim). */
export const OSM_BBOX = "39.955,-0.09,40.05,0.06";
const ENDPOINTS = ["https://overpass-api.de/api/interpreter", "https://overpass.kumi.systems/api/interpreter", "https://overpass.private.coffee/api/interpreter"];

export const OVERPASS_QUERY = `[out:json][timeout:90][bbox:${OSM_BBOX}];
(
  nwr["amenity"~"^(restaurant|cafe|bar|pub|nightclub|ice_cream|fast_food)$"]["name"];
  nwr["tourism"~"^(museum|attraction|hotel|viewpoint|gallery)$"]["name"];
  nwr["historic"~"^(monument|castle|church|memorial)$"]["name"];
  nwr["leisure"~"^(park|beach_resort)$"]["name"];
);
out center tags 5000;`;

export interface OsmElement {
  type: "node" | "way" | "relation";
  id: number;
  lat?: number;
  lon?: number;
  center?: { lat: number; lon: number };
  tags: Record<string, string>;
}
export interface OverpassResponse {
  osm3s?: { timestamp_osm_base?: string };
  elements: OsmElement[];
}

const FOREIGN_CITY = /(almassora|almazora|vila-real|villarreal|benic[aà]ssim|borriol)/i;

export function categorize(tags: Record<string, string>): { category: PlaceCategorySlug; subcategory: string | null } | null {
  const cuisine = (tags.cuisine ?? "").toLowerCase();
  const sub = cuisine ? cuisine.split(";")[0].replace(/_/g, " ") : null;
  switch (tags.amenity) {
    case "restaurant":
      if (/sushi|japanese/.test(cuisine)) return { category: "sushi", subcategory: sub };
      if (/tapas/.test(cuisine)) return { category: "tapas", subcategory: sub };
      if (/paella|rice|arro/.test(cuisine)) return { category: "arroces", subcategory: sub };
      return { category: "restaurantes", subcategory: sub };
    case "fast_food":
      return { category: "restaurantes", subcategory: sub ?? "comida rápida" };
    case "cafe":
    case "ice_cream":
      return { category: "cafeterias", subcategory: tags.amenity === "ice_cream" ? "heladería" : sub };
    case "bar":
      return { category: "bares", subcategory: sub };
    case "pub":
      return { category: "pubs", subcategory: sub };
    case "nightclub":
      return { category: "discotecas", subcategory: null };
  }
  switch (tags.tourism) {
    case "hotel":
      return { category: "hoteles", subcategory: tags.stars ? `${tags.stars} estrellas` : null };
    case "museum":
    case "gallery":
      return { category: "museos", subcategory: tags.tourism === "gallery" ? "galería" : null };
    case "attraction":
    case "viewpoint":
      return { category: "turismo", subcategory: tags.tourism === "viewpoint" ? "mirador" : null };
  }
  if (tags.historic && /^(monument|castle|church|memorial)$/.test(tags.historic)) return { category: "monumentos", subcategory: tags.historic === "church" ? "iglesia" : tags.historic === "castle" ? "castillo" : null };
  if (tags.leisure === "park") return { category: "parques", subcategory: null };
  if (tags.leisure === "beach_resort") return { category: "beach-clubs", subcategory: null };
  return null;
}

const ZONE_RADIUS_M = 1300;
export function districtFor(lat: number, lon: number): string | null {
  let best: { name: string; d: number } | null = null;
  for (const z of RENTAL_ZONES) {
    if (z.latitude === null || z.longitude === null) continue;
    const d = distanceMeters({ latitude: lat, longitude: lon }, { latitude: z.latitude, longitude: z.longitude });
    if (d <= ZONE_RADIUS_M && (!best || d < best.d)) best = { name: z.name, d };
  }
  return best?.name ?? null;
}

const curatedNames = new Set(CURATED_PLACES.map((p) => normalizeForSearch(p.name)));

export function normalizeOsmElement(e: OsmElement, now: string, osmTimestamp: string | null): Place | null {
  const lat = e.lat ?? e.center?.lat;
  const lon = e.lon ?? e.center?.lon;
  const name = e.tags.name?.trim();
  if (!name || lat === undefined || lon === undefined) return null;
  if (e.tags["addr:city"] && FOREIGN_CITY.test(e.tags["addr:city"])) return null;
  if (curatedNames.has(normalizeForSearch(name))) return null; // ya existe como lugar curado
  const cat = categorize(e.tags);
  if (!cat) return null;
  const street = e.tags["addr:street"];
  const address = street ? `${street}${e.tags["addr:housenumber"] ? `, ${e.tags["addr:housenumber"]}` : ""}` : null;
  const website = e.tags.website ?? e.tags["contact:website"] ?? null;
  const phone = e.tags.phone ?? e.tags["contact:phone"] ?? null;
  const instagram = e.tags["contact:instagram"] ? (e.tags["contact:instagram"].startsWith("http") ? e.tags["contact:instagram"] : `https://instagram.com/${e.tags["contact:instagram"].replace(/^@/, "")}`) : null;
  const facebook = e.tags["contact:facebook"] ? (e.tags["contact:facebook"].startsWith("http") ? e.tags["contact:facebook"] : `https://facebook.com/${e.tags["contact:facebook"]}`) : null;
  const external = `${e.type}/${e.id}`;
  const place: Place = {
    id: `osm:${external}`,
    slug: `${slugify(name)}-${e.id.toString(36)}`,
    name,
    description: e.tags.description ?? null,
    category: cat.category,
    subcategory: cat.subcategory,
    address,
    postal_code: e.tags["addr:postcode"] ?? null,
    district: districtFor(lat, lon),
    latitude: lat,
    longitude: lon,
    phone,
    website,
    instagram,
    facebook,
    opening_hours: e.tags.opening_hours ? { horario: e.tags.opening_hours } : null,
    price_range: null,
    image_url: null,
    image_credit: null,
    image_credit_url: null,
    image_checked_at: null,
    external_refs: Object.fromEntries(["wikidata", "wikimedia_commons", "image", "wikipedia"].filter((k) => e.tags[k]).map((k) => [k, e.tags[k]])),
    featured: false,
    sponsored: false,
    verified: false,
    source_type: "open_data",
    source_last_updated: osmTimestamp ? osmTimestamp.slice(0, 10) : now.slice(0, 10),
    business_id: null,
    status: "PUBLISHED",
    source_id: OSM_PLACES_SOURCE.id,
    source_name: "OpenStreetMap",
    source_url: `https://www.openstreetmap.org/${external}`,
    source_external_id: external,
    source_hash: null,
    scraped_at: now,
    source_updated_at: osmTimestamp,
  };
  place.source_hash = stableHash({ ...place, scraped_at: null, source_hash: null });
  return place;
}

export function createOsmPlacesAdapter(options: { endpoints?: string[] } = {}): SourceAdapter<OverpassResponse, OsmElement, Place> {
  return {
    definition: OSM_PLACES_SOURCE,
    async fetch(ctx) {
      const problems: string[] = [];
      for (const url of options.endpoints ?? ENDPOINTS) {
        try {
          const res = await fetchWithPolicy(url, { method: "POST", body: new URLSearchParams({ data: OVERPASS_QUERY }), timeoutMs: 150000, retries: 0, minIntervalMs: 2000, headers: { "Content-Type": "application/x-www-form-urlencoded", Accept: "application/json" } });
          if (!res.ok) {
            problems.push(`${url} → HTTP ${res.status}`);
            continue;
          }
          const data = (await res.json()) as OverpassResponse;
          if (!Array.isArray(data.elements)) throw new Error("respuesta sin elements");
          ctx.log.info("osm.fetched", { url, elements: data.elements.length });
          return data;
        } catch (err) {
          problems.push(`${url} → ${err instanceof Error ? err.message : String(err)}`);
        }
      }
      throw new Error(`Overpass no disponible: ${problems.join(" | ")}`);
    },
    parse(data) {
      return data.elements.filter((e) => e.tags && e.tags.name);
    },
    normalize(elements, ctx) {
      const now = ctx.now.toISOString();
      const seen = new Set<string>();
      const out: Place[] = [];
      for (const e of elements) {
        const p = normalizeOsmElement(e, now, null);
        if (!p) continue;
        const key = `${normalizeForSearch(p.name)}|${p.latitude!.toFixed(3)}|${p.longitude!.toFixed(3)}`;
        if (seen.has(key)) continue; // mismo local mapeado como nodo y como edificio
        seen.add(key);
        out.push(p);
      }
      return out;
    },
    validate(items): ValidationOutcome<Place> {
      const valid: Place[] = [];
      const invalid: ValidationOutcome<Place>["invalid"] = [];
      for (const item of items) {
        const r = PlaceSchema.safeParse(item);
        if (r.success) valid.push(r.data);
        else invalid.push({ item, error: r.error.issues.map((i) => `${i.path.join(".")}: ${i.message}`).join("; ") });
      }
      return { valid, invalid };
    },
    save(items, ctx) {
      return ctx.sink.upsertPlaces(items, OSM_PLACES_SOURCE.id);
    },
  };
}
