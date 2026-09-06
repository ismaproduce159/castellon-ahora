import "server-only";
import { logger } from "@/lib/logger";
import { getSupabaseAdmin } from "@/lib/supabase/admin";
import { isDbMode } from "./sync";

export type AnalyticsEvent =
  | "search"
  | "event_view"
  | "place_view"
  | "promotion_view"
  | "promotion_claim"
  | "rental_view"
  | "rental_lead"
  | "whatsapp_click"
  | "phone_click"
  | "directions_click"
  | "website_click"
  | "map_click"
  | "profile_view";

/**
 * Analytics compatible con privacidad: sin IP, sin identificadores persistentes
 * salvo el id de sesión anónimo (cookie de sesión) cuando existe.
 */
export async function track(event: AnalyticsEvent, data: { entity_type?: string; entity_id?: string; business_id?: string | null; session_id?: string | null; metadata?: Record<string, unknown> } = {}): Promise<void> {
  try {
    if (!isDbMode()) {
      logger.debug("analytics", { event, ...data });
      return;
    }
    await getSupabaseAdmin()!.from("business_analytics").insert({
      event_name: event,
      entity_type: data.entity_type ?? null,
      entity_id: data.entity_id ?? null,
      business_id: data.business_id ?? null,
      anonymous_session_id: data.session_id ?? null,
      metadata: data.metadata ?? null,
    });
  } catch (err) {
    logger.warn("analytics.failed", { event, error: String(err) });
  }
}

export interface EntityStats {
  views: number;
  clicks: Record<string, number>;
}

export async function getEntityStats(entityType: string, entityId: string): Promise<EntityStats> {
  if (!isDbMode()) return { views: 0, clicks: {} };
  const { data } = await getSupabaseAdmin()!.from("business_analytics").select("event_name").eq("entity_type", entityType).eq("entity_id", entityId).limit(5000);
  const stats: EntityStats = { views: 0, clicks: {} };
  for (const row of (data ?? []) as Array<{ event_name: string }>) {
    if (row.event_name.endsWith("_view")) stats.views++;
    else stats.clicks[row.event_name] = (stats.clicks[row.event_name] ?? 0) + 1;
  }
  return stats;
}
