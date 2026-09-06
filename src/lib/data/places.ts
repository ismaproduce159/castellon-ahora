import "server-only";
import { withinRadius, type LatLng } from "@/lib/geo";
import { PlaceSchema, type NearbyQuery, type Place, type PlaceInput } from "@/lib/schemas";
import { normalizeForSearch, slugify } from "@/lib/text";
import { getSupabaseAdmin } from "@/lib/supabase/admin";
import { ensureSeeded } from "./bootstrap";
import { invalidateMemo, memo, TTL } from "./cache";
import { isDbMode } from "./sync";
import { likeEscape, parseRow, parseRows } from "./util";

export interface PlaceListQuery {
  category?: string;
  district?: string;
  q?: string;
  featured?: boolean;
  limit?: number;
  includeHidden?: boolean;
}

export async function getPlaces(query: PlaceListQuery = {}): Promise<Place[]> {
  const limit = query.limit ?? 60;
  if (isDbMode()) {
    const db = getSupabaseAdmin()!;
    return memo(`places:${JSON.stringify(query)}`, TTL.medium, async () => {
      let sel = db.from("places").select("*").order("featured", { ascending: false }).order("name").limit(limit);
      if (!query.includeHidden) sel = sel.eq("status", "PUBLISHED");
      if (query.category) sel = sel.eq("category", query.category);
      if (query.district) sel = sel.eq("district", query.district);
      if (query.featured) sel = sel.eq("featured", true);
      if (query.q) sel = sel.ilike("name", `%${likeEscape(query.q)}%`);
      const { data, error } = await sel;
      if (error) throw new Error(error.message);
      return parseRows(PlaceSchema, data, "places");
    });
  }
  const store = ensureSeeded();
  const q = query.q ? normalizeForSearch(query.q) : null;
  return [...store.places.values()]
    .filter((p) => query.includeHidden || p.status === "PUBLISHED")
    .filter((p) => !query.category || p.category === query.category)
    .filter((p) => !query.district || p.district === query.district)
    .filter((p) => !query.featured || p.featured)
    .filter((p) => !q || normalizeForSearch(`${p.name} ${p.description ?? ""} ${p.category}`).includes(q))
    .sort((a, b) => Number(b.featured) - Number(a.featured) || a.name.localeCompare(b.name))
    .slice(0, limit);
}

export async function getPlaceBySlug(slug: string): Promise<Place | null> {
  if (isDbMode()) {
    const { data } = await getSupabaseAdmin()!.from("places").select("*").eq("slug", slug).maybeSingle();
    return parseRow(PlaceSchema, data, "place");
  }
  return [...ensureSeeded().places.values()].find((p) => p.slug === slug) ?? null;
}

export async function getPlaceById(id: string): Promise<Place | null> {
  if (isDbMode()) {
    const { data } = await getSupabaseAdmin()!.from("places").select("*").eq("id", id).maybeSingle();
    return parseRow(PlaceSchema, data, "place");
  }
  return ensureSeeded().places.get(id) ?? null;
}

export async function getPlacesNearby(q: NearbyQuery): Promise<Array<Place & { distance_m: number }>> {
  const center: LatLng = { latitude: q.lat, longitude: q.lng };
  if (isDbMode()) {
    const db = getSupabaseAdmin()!;
    const { data, error } = await db.rpc("places_within_radius", { lat: q.lat, lng: q.lng, radius_m: q.radius, cat: q.category ?? null, max_rows: q.limit });
    if (error) throw new Error(error.message);
    const rows = (data ?? []) as Array<{ id: string; distance_m: number }>;
    if (rows.length === 0) return [];
    const { data: places } = await db.from("places").select("*").in("id", rows.map((r) => r.id));
    const byId = new Map(parseRows(PlaceSchema, places, "places").map((p) => [p.id, p]));
    return rows.map((r) => ({ ...byId.get(r.id)!, distance_m: Math.round(r.distance_m) })).filter((p) => p.id);
  }
  const all = await getPlaces({ category: q.category, limit: 500 });
  return withinRadius(all, center, q.radius)
    .slice(0, q.limit)
    .map((x) => ({ ...x.item, distance_m: Math.round(x.distance) }));
}

export async function getDistricts(): Promise<string[]> {
  const places = await getPlaces({ limit: 500 });
  return [...new Set(places.map((p) => p.district).filter((d): d is string => Boolean(d)))].sort();
}

/** Alta/edición desde el panel de administración. */
export async function upsertPlace(input: Partial<PlaceInput> & { name: string; category: Place["category"] }): Promise<Place> {
  const now = new Date().toISOString();
  const id = input.id ?? `admin:${slugify(input.name)}-${Math.random().toString(36).slice(2, 7)}`;
  const place = PlaceSchema.parse({
    description: null, subcategory: null, address: null, postal_code: null, district: null, latitude: null, longitude: null, phone: null, website: null,
    instagram: null, facebook: null, opening_hours: null, price_range: null, image_url: null, image_credit: null, image_credit_url: null, image_checked_at: null, external_refs: {}, featured: false, sponsored: false, verified: false,
    source_type: "manual", source_last_updated: now.slice(0, 10), business_id: null, status: "PUBLISHED",
    source_id: "admin", source_name: "Castellón Ahora", source_url: null, source_external_id: null, source_hash: null, scraped_at: null, source_updated_at: null,
    ...input,
    id,
    slug: input.slug ?? slugify(input.name),
    created_at: input.created_at ?? now,
    updated_at: now,
  });
  if (isDbMode()) {
    const { error } = await getSupabaseAdmin()!.from("places").upsert(place, { onConflict: "id" });
    if (error) throw new Error(error.message);
    invalidateMemo("places:");
  } else {
    ensureSeeded().places.set(place.id, place);
  }
  return place;
}

/** Vincula una ficha a un negocio aprobado y la marca verificada. */
export async function setPlaceBusiness(id: string, businessId: string): Promise<void> {
  if (isDbMode()) {
    const { error } = await getSupabaseAdmin()!.from("places").update({ business_id: businessId, verified: true }).eq("id", id);
    if (error) throw new Error(error.message);
    invalidateMemo("places:");
    return;
  }
  const p = ensureSeeded().places.get(id);
  if (p) ensureSeeded().places.set(id, { ...p, business_id: businessId, verified: true });
}

export async function setPlaceFlags(id: string, flags: Partial<Pick<Place, "featured" | "sponsored" | "verified" | "status">>): Promise<void> {
  if (isDbMode()) {
    const { error } = await getSupabaseAdmin()!.from("places").update(flags).eq("id", id);
    if (error) throw new Error(error.message);
    invalidateMemo("places:");
    return;
  }
  const p = ensureSeeded().places.get(id);
  if (p) ensureSeeded().places.set(id, { ...p, ...flags });
}
