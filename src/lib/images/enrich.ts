import type { SupabaseClient } from "@supabase/supabase-js";
import { logger } from "@/lib/logger";
import { PlaceSchema, type Place } from "@/lib/schemas";
import { findFreeImage } from "./wikimedia";

/**
 * Enriquecimiento de fotos libres, independiente del entorno (sirve para la ruta de cron y para la CLI).
 * El almacén se inyecta: Supabase (service role) o el mapa en memoria.
 */
export type ImagePatch = Pick<Place, "image_url" | "image_credit" | "image_credit_url" | "image_checked_at">;

export interface ImageStore {
  candidates(limit: number, cutoffIso: string): Promise<Place[]>;
  save(place: Place, patch: ImagePatch): Promise<void>;
}

export interface EnrichResult {
  checked: number;
  found: number;
  skipped: number;
  pending: number;
  duration_ms: number;
}

/** Categorías con más probabilidad de tener foto libre (espacios públicos y patrimonio) se revisan primero. */
const PRIORITY: Place["category"][] = ["museos", "monumentos", "parques", "cultura", "turismo", "playas", "transporte", "hoteles", "deporte", "compras", "restaurantes", "cafeterias", "bares", "tapas", "arroces", "sushi", "beach-clubs", "pubs", "discotecas", "familias", "salud", "servicios", "parking"];
export const RECHECK_DAYS = 30;

export function rankCandidates(places: Place[]): Place[] {
  const rank = (p: Place) => (Object.keys(p.external_refs ?? {}).length ? -1 : PRIORITY.indexOf(p.category));
  return [...places].sort((a, b) => rank(a) - rank(b) || a.name.localeCompare(b.name));
}

export function createSupabaseImageStore(db: SupabaseClient): ImageStore {
  return {
    async candidates(limit, cutoff) {
      // Sin foto y no revisados recientemente; además, siempre los que traen referencias de OSM
      // (wikidata / wikimedia_commons), porque una nueva sincronización puede haberlas añadido.
      const base = db.from("places").select("*").eq("status", "PUBLISHED").is("image_url", null);
      const [a, b] = await Promise.all([base.or(`image_checked_at.is.null,image_checked_at.lt.${cutoff}`).limit(2000), db.from("places").select("*").eq("status", "PUBLISHED").is("image_url", null).neq("external_refs", "{}").limit(500)]);
      if (a.error) throw new Error(a.error.message);
      if (b.error) throw new Error(b.error.message);
      const seen = new Set<string>();
      const places = [...(a.data ?? []), ...(b.data ?? [])].map((r) => PlaceSchema.safeParse(r)).filter((r) => r.success).map((r) => r.data).filter((p) => !seen.has(p.id) && seen.add(p.id));
      return rankCandidates(places).slice(0, limit);
    },
    async save(place, patch) {
      const { error } = await db.from("places").update(patch).eq("id", place.id);
      if (error) throw new Error(error.message);
    },
  };
}

export function createMemoryImageStore(map: Map<string, Place>): ImageStore {
  return {
    async candidates(limit, cutoff) {
      return rankCandidates([...map.values()].filter((p) => p.status === "PUBLISHED" && !p.image_url && (!p.image_checked_at || p.image_checked_at < cutoff || Object.keys(p.external_refs ?? {}).length > 0))).slice(0, limit);
    },
    async save(place, patch) {
      map.set(place.id, { ...place, ...patch });
    },
  };
}

/**
 * Asigna fotos libres (Wikidata P18 / Wikimedia Commons) a los lugares sin imagen. Idempotente y por lotes:
 * cada ejecución revisa como máximo `limit` lugares y anota `image_checked_at` para no repetir en 30 días.
 */
export async function enrichImages(store: ImageStore, opts: { limit?: number; budgetMs?: number } = {}): Promise<EnrichResult> {
  const started = Date.now();
  const limit = opts.limit ?? 60;
  const budgetMs = opts.budgetMs ?? 200_000;
  const cutoff = new Date(Date.now() - RECHECK_DAYS * 86400000).toISOString();
  const list = await store.candidates(limit + 1, cutoff);
  const result: EnrichResult = { checked: 0, found: 0, skipped: 0, pending: Math.max(0, list.length - limit), duration_ms: 0 };
  for (const place of list.slice(0, limit)) {
    if (Date.now() - started > budgetMs) {
      result.skipped++;
      continue;
    }
    const now = new Date().toISOString();
    const img = await findFreeImage({ name: place.name, latitude: place.latitude, longitude: place.longitude, refs: place.external_refs });
    result.checked++;
    if (img) {
      result.found++;
      await store.save(place, { image_url: img.url, image_credit: img.credit, image_credit_url: img.credit_url, image_checked_at: now });
      logger.info("images.assigned", { place: place.slug, file: img.title });
    } else {
      await store.save(place, { image_url: null, image_credit: null, image_credit_url: null, image_checked_at: now });
    }
  }
  result.duration_ms = Date.now() - started;
  logger.info("images.enrich", { ...result });
  return result;
}
