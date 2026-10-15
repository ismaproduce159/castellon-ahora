import "server-only";
import { randomUUID } from "node:crypto";
import { withinRadius, type LatLng } from "@/lib/geo";
import { isPromotionActive, PromotionRedemptionSchema, PromotionSchema, type Promotion, type PromotionRedemption, type PromotionStatus } from "@/lib/schemas";
import { normalizePromotionInput, type PromotionDraft } from "@/lib/sources/manual";
import { randomToken } from "@/lib/text";
import { getSupabaseAdmin } from "@/lib/supabase/admin";
import { ensureSeeded } from "./bootstrap";
import { invalidateMemo, memo, TTL } from "./cache";
import { demoDataVisible, withoutHiddenDemo } from "./demo";
import { isDbMode } from "./sync";
import { parseRow, parseRows } from "./util";

export interface PromotionQuery {
  limit?: number;
  district?: string;
  category?: string;
  featuredFirst?: boolean;
  webExclusiveOnly?: boolean;
}

export async function listActivePromotions(q: PromotionQuery = {}): Promise<Promotion[]> {
  const limit = q.limit ?? 40;
  const now = new Date();
  let items: Promotion[];
  if (isDbMode()) {
    items = await memo(`promotions:active`, TTL.short, async () => {
      const { data, error } = await getSupabaseAdmin()!.from("promotions").select("*").eq("status", "ACTIVE").lte("start_at", now.toISOString()).or(`end_at.is.null,end_at.gte.${now.toISOString()}`).order("featured", { ascending: false }).order("created_at", { ascending: false }).limit(200);
      if (error) throw new Error(error.message);
      return parseRows(PromotionSchema, data, "promotions");
    });
  } else {
    items = [...ensureSeeded().promotions.values()];
  }
  return withoutHiddenDemo(items)
    .filter((p) => isPromotionActive(p, now))
    .filter((p) => !q.district || p.district === q.district)
    .filter((p) => !q.category || p.category === q.category)
    .filter((p) => !q.webExclusiveOnly || p.web_exclusive)
    .sort((a, b) => Number(b.featured) - Number(a.featured) || Number(b.sponsored) - Number(a.sponsored) || (b.created_at ?? "").localeCompare(a.created_at ?? ""))
    .slice(0, limit);
}

export async function getPromotionBySlug(slug: string, opts: { includeInactive?: boolean } = {}): Promise<Promotion | null> {
  let p: Promotion | null;
  if (isDbMode()) {
    const { data } = await getSupabaseAdmin()!.from("promotions").select("*").eq("slug", slug).maybeSingle();
    p = parseRow(PromotionSchema, data, "promotion");
  } else {
    p = [...ensureSeeded().promotions.values()].find((x) => x.slug === slug) ?? null;
  }
  if (!p) return null;
  if (!opts.includeInactive && p.status !== "ACTIVE") return null;
  if (!opts.includeInactive && p.is_demo && !demoDataVisible()) return null;
  return p;
}

export async function getPromotionsNear(center: LatLng, radiusM = 800, limit = 6): Promise<Array<Promotion & { distance_m: number }>> {
  const all = await listActivePromotions({ limit: 200 });
  return withinRadius(all, center, radiusM)
    .slice(0, limit)
    .map((x) => ({ ...x.item, distance_m: Math.round(x.distance) }));
}

/** Genera un canje (código + token no predecible) respetando el límite de canjes. */
export async function claimPromotion(promotionId: string, anonymousSessionId: string, userId: string | null = null): Promise<{ redemption: PromotionRedemption; promotion: Promotion } | { error: string }> {
  const promotion = isDbMode()
    ? parseRow(PromotionSchema, (await getSupabaseAdmin()!.from("promotions").select("*").eq("id", promotionId).maybeSingle()).data, "promotion")
    : ensureSeeded().promotions.get(promotionId) ?? null;
  if (!promotion) return { error: "Promoción no encontrada" };
  if (!isPromotionActive(promotion)) return { error: "La promoción no está activa o se ha agotado" };

  // Un canje por sesión y promoción
  const existing = isDbMode()
    ? parseRow(PromotionRedemptionSchema, (await getSupabaseAdmin()!.from("promotion_redemptions").select("*").eq("promotion_id", promotionId).eq("anonymous_session_id", anonymousSessionId).maybeSingle()).data, "redemption")
    : [...ensureSeeded().redemptions.values()].find((r) => r.promotion_id === promotionId && r.anonymous_session_id === anonymousSessionId) ?? null;
  if (existing) return { redemption: existing, promotion };

  const redemption = PromotionRedemptionSchema.parse({
    id: randomUUID(),
    promotion_id: promotionId,
    anonymous_session_id: anonymousSessionId,
    user_id: userId,
    code: promotion.promo_code ?? `CA-${randomToken(4).toUpperCase().replace(/[^A-Z0-9]/g, "").slice(0, 6)}`,
    token: randomToken(24),
    created_at: new Date().toISOString(),
    redeemed_at: null,
    business_confirmed: false,
    metadata: null,
  });
  if (isDbMode()) {
    const db = getSupabaseAdmin()!;
    const { error } = await db.from("promotion_redemptions").insert(redemption);
    if (error) throw new Error(error.message);
    await db.from("promotions").update({ current_redemptions: promotion.current_redemptions + 1 }).eq("id", promotionId);
    invalidateMemo("promotions:");
  } else {
    const store = ensureSeeded();
    store.redemptions.set(redemption.id, redemption);
    promotion.current_redemptions += 1;
  }
  return { redemption, promotion };
}

export async function getRedemptionByToken(token: string): Promise<{ redemption: PromotionRedemption; promotion: Promotion } | null> {
  let redemption: PromotionRedemption | null;
  if (isDbMode()) {
    const { data } = await getSupabaseAdmin()!.from("promotion_redemptions").select("*").eq("token", token).maybeSingle();
    redemption = parseRow(PromotionRedemptionSchema, data, "redemption");
  } else {
    redemption = [...ensureSeeded().redemptions.values()].find((r) => r.token === token) ?? null;
  }
  if (!redemption) return null;
  const promotion = isDbMode()
    ? parseRow(PromotionSchema, (await getSupabaseAdmin()!.from("promotions").select("*").eq("id", redemption.promotion_id).maybeSingle()).data, "promotion")
    : ensureSeeded().promotions.get(redemption.promotion_id) ?? null;
  return promotion ? { redemption, promotion } : null;
}

// Administración -------------------------------------------------------------
export async function listPromotionsAdmin(status?: PromotionStatus): Promise<Promotion[]> {
  if (isDbMode()) {
    let sel = getSupabaseAdmin()!.from("promotions").select("*").order("created_at", { ascending: false }).limit(300);
    if (status) sel = sel.eq("status", status);
    const { data, error } = await sel;
    if (error) throw new Error(error.message);
    return parseRows(PromotionSchema, data, "promotions");
  }
  return [...ensureSeeded().promotions.values()].filter((p) => !status || p.status === status);
}

export async function savePromotion(input: PromotionDraft): Promise<Promotion> {
  const promo = normalizePromotionInput(input);
  if (isDbMode()) {
    const { error } = await getSupabaseAdmin()!.from("promotions").upsert(promo, { onConflict: "id" });
    if (error) throw new Error(error.message);
    invalidateMemo("promotions:");
  } else {
    ensureSeeded().promotions.set(promo.id, promo);
  }
  return promo;
}

export async function setPromotionStatus(id: string, status: PromotionStatus): Promise<void> {
  if (isDbMode()) {
    const { error } = await getSupabaseAdmin()!.from("promotions").update({ status, updated_at: new Date().toISOString() }).eq("id", id);
    if (error) throw new Error(error.message);
    invalidateMemo("promotions:");
    return;
  }
  const p = ensureSeeded().promotions.get(id);
  if (p) p.status = status;
}

export async function getPromotionSlugs(): Promise<Array<{ slug: string; updated_at?: string }>> {
  return (await listActivePromotions({ limit: 200 })).map((p) => ({ slug: p.slug, updated_at: p.updated_at }));
}
