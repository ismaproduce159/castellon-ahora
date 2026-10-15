import "server-only";
import { randomUUID } from "node:crypto";
import { approximateLocation, withinRadius, type LatLng } from "@/lib/geo";
import { logger } from "@/lib/logger";
import { RentalImageSchema, RentalListingSchema, RentalZoneSchema, type RentalFilters, type RentalListing, type RentalStatus, type RentalZone } from "@/lib/schemas";
import { normalizeRentalSubmission } from "@/lib/sources/manual";
import { notifyRentalAlerts } from "@/lib/notifications";
import { normalizeForSearch } from "@/lib/text";
import { getTodayInCastellon } from "@/lib/time";
import { getSupabaseAdmin } from "@/lib/supabase/admin";
import { ensureSeeded } from "./bootstrap";
import { invalidateMemo, memo, TTL } from "./cache";
import { demoDataVisible, withoutHiddenDemo } from "./demo";
import { RENTAL_ZONES } from "./seed-demo";
import { isDbMode } from "./sync";
import { likeEscape, parseRow, parseRows } from "./util";

export interface RentalListResult {
  items: RentalListing[];
  total: number;
  page: number;
  page_size: number;
}

/** Aplica la precisión de ubicación antes de exponer un anuncio públicamente. */
export function publicLocation(r: RentalListing): RentalListing {
  if (r.latitude === null || r.longitude === null) return r;
  if (r.location_precision === "EXACT") return r;
  if (r.location_precision === "DISTRICT_ONLY") return { ...r, latitude: null, longitude: null, address_public: null };
  const approx = approximateLocation({ latitude: r.latitude, longitude: r.longitude }, r.id, 250);
  return { ...r, latitude: approx.latitude, longitude: approx.longitude, address_public: null };
}

function applyFilters(items: RentalListing[], f: Partial<RentalFilters>, today: string): RentalListing[] {
  const q = f.q ? normalizeForSearch(f.q) : null;
  return items
    .filter((r) => r.status === "PUBLISHED")
    .filter((r) => !q || normalizeForSearch(`${r.title} ${r.description} ${r.district ?? ""} ${r.zone_slug ?? ""}`).includes(q))
    .filter((r) => f.min_price === undefined || r.price >= f.min_price)
    .filter((r) => f.max_price === undefined || r.price <= f.max_price)
    .filter((r) => f.bedrooms === undefined || (r.bedrooms ?? 0) >= f.bedrooms)
    .filter((r) => f.bathrooms === undefined || (r.bathrooms ?? 0) >= f.bathrooms)
    .filter((r) => !f.property_type || r.property_type === f.property_type)
    .filter((r) => !f.rental_type || r.rental_type === f.rental_type)
    .filter((r) => !f.zone || r.zone_slug === f.zone)
    .filter((r) => !f.furnished || r.furnished)
    .filter((r) => !f.pets || r.pets_allowed)
    .filter((r) => !f.parking || r.parking)
    .filter((r) => !f.pool || r.pool)
    .filter((r) => !f.elevator || r.elevator)
    .filter((r) => !f.terrace || r.terrace)
    .filter((r) => !f.available_now || !r.available_from || r.available_from <= today);
}

function sortRentals(items: RentalListing[], sort: RentalFilters["sort"]): RentalListing[] {
  const byFeatured = (a: RentalListing, b: RentalListing) => Number(b.featured) - Number(a.featured);
  const arr = [...items];
  if (sort === "price_asc") return arr.sort((a, b) => byFeatured(a, b) || a.price - b.price);
  if (sort === "price_desc") return arr.sort((a, b) => byFeatured(a, b) || b.price - a.price);
  return arr.sort((a, b) => byFeatured(a, b) || (b.published_at ?? "").localeCompare(a.published_at ?? ""));
}

export async function listRentals(filters: Partial<RentalFilters> = {}): Promise<RentalListResult> {
  const page = filters.page ?? 1;
  const pageSize = filters.limit ?? 30;
  const sort = filters.sort ?? "recent";
  const { today } = getTodayInCastellon();

  if (isDbMode()) {
    const db = getSupabaseAdmin()!;
    return memo(`rentals:${JSON.stringify(filters)}`, TTL.short, async () => {
      let sel = db.from("rental_listings").select("*, images:rental_images(*)", { count: "exact" }).eq("status", "PUBLISHED");
      if (!demoDataVisible()) sel = sel.eq("is_demo", false);
      if (filters.q) sel = sel.ilike("title", `%${likeEscape(filters.q)}%`);
      if (filters.min_price !== undefined) sel = sel.gte("price", filters.min_price);
      if (filters.max_price !== undefined) sel = sel.lte("price", filters.max_price);
      if (filters.bedrooms !== undefined) sel = sel.gte("bedrooms", filters.bedrooms);
      if (filters.bathrooms !== undefined) sel = sel.gte("bathrooms", filters.bathrooms);
      if (filters.property_type) sel = sel.eq("property_type", filters.property_type);
      if (filters.rental_type) sel = sel.eq("rental_type", filters.rental_type);
      if (filters.zone) sel = sel.eq("zone_slug", filters.zone);
      for (const flag of ["furnished", "parking", "pool", "elevator", "terrace"] as const) if (filters[flag]) sel = sel.eq(flag, true);
      if (filters.pets) sel = sel.eq("pets_allowed", true);
      if (filters.available_now) sel = sel.or(`available_from.is.null,available_from.lte.${today}`);
      sel = sel.order("featured", { ascending: false });
      if (sort === "price_asc") sel = sel.order("price", { ascending: true });
      else if (sort === "price_desc") sel = sel.order("price", { ascending: false });
      else sel = sel.order("published_at", { ascending: false, nullsFirst: false });
      const from = (page - 1) * pageSize;
      const { data, error, count } = await sel.range(from, from + pageSize - 1);
      if (error) throw new Error(error.message);
      const items = parseRows(RentalListingSchema, data, "rentals").map(publicLocation);
      return { items, total: count ?? items.length, page, page_size: pageSize };
    });
  }

  const all = applyFilters(withoutHiddenDemo([...ensureSeeded().rentals.values()]), filters, today);
  const sorted = sortRentals(all, sort).map(publicLocation);
  const from = (page - 1) * pageSize;
  return { items: sorted.slice(from, from + pageSize), total: sorted.length, page, page_size: pageSize };
}

export async function getLatestRentals(limit = 6): Promise<RentalListing[]> {
  return (await listRentals({ limit, sort: "recent" })).items;
}

export async function getRentalBySlug(slug: string, opts: { includeUnpublished?: boolean } = {}): Promise<RentalListing | null> {
  let r: RentalListing | null = null;
  if (isDbMode()) {
    const { data } = await getSupabaseAdmin()!.from("rental_listings").select("*, images:rental_images(*)").eq("slug", slug).maybeSingle();
    r = parseRow(RentalListingSchema, data, "rental");
  } else {
    r = [...ensureSeeded().rentals.values()].find((x) => x.slug === slug) ?? null;
  }
  if (!r) return null;
  if (r.status !== "PUBLISHED" && !opts.includeUnpublished) return null;
  if (r.is_demo && !demoDataVisible() && !opts.includeUnpublished) return null;
  return r;
}

export async function getRentalById(id: string): Promise<RentalListing | null> {
  if (isDbMode()) {
    const { data } = await getSupabaseAdmin()!.from("rental_listings").select("*, images:rental_images(*)").eq("id", id).maybeSingle();
    return parseRow(RentalListingSchema, data, "rental");
  }
  return ensureSeeded().rentals.get(id) ?? null;
}

export async function getRentalsNearby(center: LatLng, radiusM = 3000, limit = 20): Promise<Array<RentalListing & { distance_m: number }>> {
  if (isDbMode()) {
    const db = getSupabaseAdmin()!;
    const { data, error } = await db.rpc("rentals_within_radius", { lat: center.latitude, lng: center.longitude, radius_m: radiusM, max_rows: limit });
    if (error) throw new Error(error.message);
    const rows = (data ?? []) as Array<{ id: string; distance_m: number }>;
    if (!rows.length) return [];
    const { data: rentals } = await db.from("rental_listings").select("*, images:rental_images(*)").in("id", rows.map((r) => r.id));
    const byId = new Map(withoutHiddenDemo(parseRows(RentalListingSchema, rentals, "rentals")).map((r) => [r.id, publicLocation(r)]));
    return rows.filter((r) => byId.has(r.id)).map((r) => ({ ...byId.get(r.id)!, distance_m: Math.round(r.distance_m) }));
  }
  const all = (await listRentals({ limit: 500 })).items;
  return withinRadius(all, center, radiusM)
    .slice(0, limit)
    .map((x) => ({ ...x.item, distance_m: Math.round(x.distance) }));
}

export async function getRentalZones(): Promise<RentalZone[]> {
  if (isDbMode()) {
    return memo("rental_zones", TTL.long, async () => {
      const { data } = await getSupabaseAdmin()!.from("rental_zones").select("*").order("sort_order");
      const zones = parseRows(RentalZoneSchema, data, "zones");
      return zones.length ? zones : RENTAL_ZONES;
    });
  }
  return RENTAL_ZONES;
}

// ----------------------------------------------------------------------------
// Prevención de fraude (comprobaciones básicas)
// ----------------------------------------------------------------------------
export interface FraudFlag {
  code: "DUPLICATE_TITLE" | "PHONE_REUSED" | "PRICE_TOO_LOW" | "PRICE_TOO_HIGH" | "DUPLICATE_IMAGE";
  message: string;
}

export function computeFraudFlags(candidate: RentalListing, existing: RentalListing[]): FraudFlag[] {
  const flags: FraudFlag[] = [];
  const title = normalizeForSearch(candidate.title);
  if (existing.some((r) => r.id !== candidate.id && normalizeForSearch(r.title) === title && r.price === candidate.price)) {
    flags.push({ code: "DUPLICATE_TITLE", message: "Existe otro anuncio con el mismo título y precio" });
  }
  if (candidate.contact_phone) {
    const reuse = existing.filter((r) => r.id !== candidate.id && r.contact_phone === candidate.contact_phone && r.status === "PUBLISHED").length;
    if (reuse >= 5) flags.push({ code: "PHONE_REUSED", message: `El teléfono aparece en ${reuse} anuncios publicados` });
  }
  const same = existing.filter((r) => r.property_type === candidate.property_type && r.rental_type === candidate.rental_type && r.status === "PUBLISHED" && !r.is_demo);
  if (same.length >= 5) {
    const prices = same.map((r) => r.price).sort((a, b) => a - b);
    const median = prices[Math.floor(prices.length / 2)];
    if (candidate.price < median * 0.35) flags.push({ code: "PRICE_TOO_LOW", message: `Precio muy por debajo de la mediana (${median} €)` });
    if (candidate.price > median * 4) flags.push({ code: "PRICE_TOO_HIGH", message: `Precio muy por encima de la mediana (${median} €)` });
  }
  const hashes = new Set(candidate.images.map((i) => i.hash).filter(Boolean));
  if (hashes.size && existing.some((r) => r.id !== candidate.id && r.images.some((i) => i.hash && hashes.has(i.hash)))) {
    flags.push({ code: "DUPLICATE_IMAGE", message: "Alguna imagen coincide con otro anuncio" });
  }
  return flags;
}

// ----------------------------------------------------------------------------
// Escritura
// ----------------------------------------------------------------------------
export async function submitRental(input: unknown, opts: { ownerUserId?: string | null } = {}): Promise<{ listing: RentalListing; flags: FraudFlag[] }> {
  const listing = normalizeRentalSubmission(input, { ownerUserId: opts.ownerUserId ?? null });
  const existing = await listAllRentalsForChecks();
  const flags = computeFraudFlags(listing, existing);
  if (isDbMode()) {
    const { images: _images, ...row } = listing;
    void _images;
    const { error } = await getSupabaseAdmin()!.from("rental_listings").insert(row);
    if (error) throw new Error(error.message);
  } else {
    ensureSeeded().rentals.set(listing.id, listing);
  }
  logger.info("rental.submitted", { id: listing.id, flags: flags.map((f) => f.code) });
  return { listing, flags };
}

async function listAllRentalsForChecks(): Promise<RentalListing[]> {
  if (isDbMode()) {
    const { data } = await getSupabaseAdmin()!.from("rental_listings").select("*, images:rental_images(*)").in("status", ["PENDING", "PUBLISHED"]).limit(2000);
    return parseRows(RentalListingSchema, data, "rentals");
  }
  return [...ensureSeeded().rentals.values()];
}

export async function listRentalsAdmin(status?: RentalStatus): Promise<RentalListing[]> {
  if (isDbMode()) {
    let sel = getSupabaseAdmin()!.from("rental_listings").select("*, images:rental_images(*)").order("created_at", { ascending: false }).limit(300);
    if (status) sel = sel.eq("status", status);
    const { data, error } = await sel;
    if (error) throw new Error(error.message);
    return parseRows(RentalListingSchema, data, "rentals");
  }
  return [...ensureSeeded().rentals.values()].filter((r) => !status || r.status === status).sort((a, b) => (b.created_at ?? "").localeCompare(a.created_at ?? ""));
}

export async function updateRental(id: string, patch: Partial<RentalListing>): Promise<RentalListing | null> {
  const now = new Date().toISOString();
  const changes: Partial<RentalListing> = { ...patch, updated_at: now };
  if (patch.status === "PUBLISHED") changes.published_at = changes.published_at ?? now;
  if (isDbMode()) {
    const { images: _images, ...row } = changes as Partial<RentalListing> & { images?: unknown };
    void _images;
    const { error } = await getSupabaseAdmin()!.from("rental_listings").update(row).eq("id", id);
    if (error) throw new Error(error.message);
    invalidateMemo("rentals:");
    const updated = await getRentalById(id);
    if (patch.status === "PUBLISHED" && updated) void notifyAlertsFor(updated);
    return updated;
  }
  const store = ensureSeeded();
  const prev = store.rentals.get(id);
  if (!prev) return null;
  const next = { ...prev, ...changes };
  store.rentals.set(id, next);
  if (patch.status === "PUBLISHED" && prev.status !== "PUBLISHED") void notifyAlertsFor(next);
  return next;
}

async function notifyAlertsFor(listing: RentalListing): Promise<void> {
  try {
    const { listRentalAlerts } = await import("./alerts");
    const alerts = (await listRentalAlerts()).filter((a) => a.active);
    if (alerts.length) await notifyRentalAlerts(listing, alerts);
    const { sendPush } = await import("@/lib/push");
    await sendPush("rentals", { title: "Nuevo alquiler en Castellón", body: ` —  €/mes`, url: `/alquileres/` });
  } catch (err) {
    logger.warn("rental.alerts.failed", { id: listing.id, error: String(err) });
  }
}

export async function addRentalImage(image: Omit<RentalListing["images"][number], "id" | "created_at">): Promise<void> {
  const row = RentalImageSchema.parse({ ...image, id: randomUUID(), created_at: new Date().toISOString() });
  if (isDbMode()) {
    const { error } = await getSupabaseAdmin()!.from("rental_images").insert(row);
    if (error) throw new Error(error.message);
    invalidateMemo("rentals:");
    return;
  }
  const store = ensureSeeded();
  const r = store.rentals.get(row.rental_listing_id);
  if (r) store.rentals.set(r.id, { ...r, images: [...r.images, row] });
}

export async function incrementRentalViews(id: string): Promise<void> {
  try {
    if (isDbMode()) {
      const db = getSupabaseAdmin()!;
      const { data } = await db.from("rental_listings").select("views").eq("id", id).maybeSingle();
      await db.from("rental_listings").update({ views: ((data as { views: number } | null)?.views ?? 0) + 1 }).eq("id", id);
    } else {
      const r = ensureSeeded().rentals.get(id);
      if (r) r.views += 1;
    }
  } catch (err) {
    logger.warn("rental.views.failed", { id, error: String(err) });
  }
}

export async function getRentalSlugs(): Promise<Array<{ slug: string; updated_at?: string }>> {
  const { items } = await listRentals({ limit: 100 });
  return items.map((r) => ({ slug: r.slug, updated_at: r.updated_at }));
}
