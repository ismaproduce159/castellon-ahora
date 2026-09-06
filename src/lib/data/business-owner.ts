import "server-only";
import { z } from "zod";
import type { BillingEvent, PlanId } from "@/lib/billing";
import { logger } from "@/lib/logger";
import { PlaceSchema, PromotionSchema, type Place, type Promotion } from "@/lib/schemas";
import { getSupabaseAdmin } from "@/lib/supabase/admin";
import { getEntityStats, type EntityStats } from "./analytics";
import { savePromotion } from "./promotions";
import { isDbMode } from "./sync";
import { parseRows } from "./util";

/** Portal de negocios (requiere Supabase Auth): datos y operaciones del propietario autenticado. */
export const BusinessSchema = z.object({
  id: z.string(),
  name: z.string(),
  contact_email: z.string().nullable(),
  contact_phone: z.string().nullable(),
  owner_user_id: z.string().nullable(),
  plan: z.enum(["FREE", "PRO", "AGENCY", "PREMIUM"]).default("FREE"),
  plan_expires_at: z.string().nullable().optional(),
  verified: z.boolean().default(false),
});
export type Business = z.infer<typeof BusinessSchema>;

/**
 * Negocios del usuario: por `owner_user_id` o, si la reclamación se hizo sin sesión, por el email
 * de contacto verificado (la cuenta se adopta como propietaria en el primer acceso).
 */
export async function getOwnedBusinesses(userId: string, email?: string | null): Promise<Business[]> {
  if (!isDbMode()) return [];
  const db = getSupabaseAdmin()!;
  if (email) {
    await db.from("businesses").update({ owner_user_id: userId }).is("owner_user_id", null).ilike("contact_email", email);
  }
  const { data } = await db.from("businesses").select("*").eq("owner_user_id", userId);
  return parseRows(BusinessSchema, data, "businesses");
}

export async function getBusinessPlaces(businessIds: string[]): Promise<Place[]> {
  if (!isDbMode() || !businessIds.length) return [];
  const { data } = await getSupabaseAdmin()!.from("places").select("*").in("business_id", businessIds);
  return parseRows(PlaceSchema, data, "places");
}

export async function getBusinessPromotions(businessIds: string[]): Promise<Promotion[]> {
  if (!isDbMode() || !businessIds.length) return [];
  const { data } = await getSupabaseAdmin()!.from("promotions").select("*").in("business_id", businessIds).order("created_at", { ascending: false });
  return parseRows(PromotionSchema, data, "promotions");
}

const EditablePlace = z.object({
  description: z.string().max(2000).nullable(),
  phone: z.string().max(30).nullable(),
  website: z.string().url().nullable(),
  instagram: z.string().url().nullable(),
  facebook: z.string().url().nullable(),
  opening_hours: z.record(z.string(), z.string()).nullable(),
  image_url: z.string().url().nullable(),
  price_range: z.enum(["€", "€€", "€€€", "€€€€"]).nullable(),
});

/** Edición limitada de la ficha por su propietario (nunca cambia categoría, destacado ni verificación). */
export async function updateOwnedPlace(userId: string, placeId: string, patch: z.input<typeof EditablePlace>): Promise<{ ok: true } | { ok: false; error: string }> {
  const owned = await getOwnedBusinesses(userId);
  const places = await getBusinessPlaces(owned.map((b) => b.id));
  if (!places.some((p) => p.id === placeId)) return { ok: false, error: "No eres propietario de esta ficha" };
  const parsed = EditablePlace.safeParse(patch);
  if (!parsed.success) return { ok: false, error: parsed.error.issues[0]?.message ?? "Datos inválidos" };
  const { error } = await getSupabaseAdmin()!.from("places").update({ ...parsed.data, source_last_updated: new Date().toISOString().slice(0, 10) }).eq("id", placeId);
  if (error) return { ok: false, error: error.message };
  return { ok: true };
}

/** Las promociones creadas por negocios nacen en PENDING hasta que la plataforma las aprueba. */
export async function createOwnedPromotion(userId: string, businessId: string, input: { title: string; headline: string | null; description: string | null; conditions: string | null; discount_type: Promotion["discount_type"]; discount_value: number | null; promo_code: string | null; start_at: string; end_at: string | null; maximum_redemptions: number | null; place_id: string | null }): Promise<{ ok: true; promotion: Promotion } | { ok: false; error: string }> {
  const owned = await getOwnedBusinesses(userId);
  const business = owned.find((b) => b.id === businessId);
  if (!business) return { ok: false, error: "No eres propietario de este negocio" };
  const { PLAN_LIMITS } = await import("@/lib/billing");
  const existing = await getBusinessPromotions([businessId]);
  if (existing.filter((p) => ["PENDING", "ACTIVE"].includes(p.status)).length >= PLAN_LIMITS[business.plan].promotions) return { ok: false, error: `Tu plan ${business.plan} permite ${PLAN_LIMITS[business.plan].promotions} promociones activas` };
  const promotion = await savePromotion({
    business_id: businessId,
    business_name: business.name,
    place_id: input.place_id,
    title: input.title,
    description: input.description,
    conditions: input.conditions,
    discount_type: input.discount_type,
    discount_value: input.discount_value,
    headline: input.headline,
    promo_code: input.promo_code,
    redemption_methods: ["CODE", "QR", "SHOW_SCREEN"],
    redirect_url: null,
    start_at: input.start_at,
    end_at: input.end_at,
    maximum_redemptions: input.maximum_redemptions,
    current_redemptions: 0,
    featured: false,
    sponsored: false,
    web_exclusive: true,
    status: "PENDING",
    terms: null,
    image_url: null,
    category: null,
    district: null,
    latitude: null,
    longitude: null,
    is_demo: false,
  });
  return { ok: true, promotion };
}

export async function getBusinessStats(places: Place[], promotions: Promotion[]): Promise<Record<string, EntityStats>> {
  const out: Record<string, EntityStats> = {};
  await Promise.all([
    ...places.map(async (p) => (out[p.id] = await getEntityStats("place", p.id))),
    ...promotions.map(async (p) => (out[p.id] = await getEntityStats("promotion", p.id))),
  ]);
  return out;
}

const PRODUCT_TO_PLAN: Record<string, PlanId> = { PRO: "PRO", AGENCY: "AGENCY", PREMIUM: "PREMIUM", pro_subscription: "PRO", agency_premium: "PREMIUM" };

/** Registra el evento de pago (idempotente) y aplica el efecto: cambio de plan o destacado. */
export async function recordBillingEvent(provider: string, event: BillingEvent): Promise<void> {
  if (!isDbMode()) {
    logger.info("billing.event.memory", { id: event.id, type: event.type });
    return;
  }
  const db = getSupabaseAdmin()!;
  const { error } = await db.from("billing_events").insert({ id: event.id, provider, type: event.type, business_id: event.businessId, product: event.product, amount_cents: event.amountCents, currency: event.currency, payload: event.payload });
  if (error) {
    if (error.code === "23505") return; // evento ya procesado
    throw new Error(error.message);
  }
  if (event.type === "checkout.session.completed" && event.businessId && event.product) {
    const plan = PRODUCT_TO_PLAN[event.product];
    if (plan) await db.from("businesses").update({ plan, plan_expires_at: new Date(Date.now() + 31 * 86400000).toISOString() }).eq("id", event.businessId);
    if (event.product === "featured_place") await db.from("places").update({ featured: true }).eq("business_id", event.businessId);
  }
  if (event.type === "customer.subscription.deleted" && event.businessId) await db.from("businesses").update({ plan: "FREE", plan_expires_at: null }).eq("id", event.businessId);
}
