import { z } from "zod";
import { fail, ok, rateKeyFromRequest, withHandler } from "@/lib/api";
import { track, type AnalyticsEvent } from "@/lib/data/analytics";
import { rateLimit } from "@/lib/data/leads";

const EVENTS = ["search", "event_view", "place_view", "promotion_view", "promotion_claim", "rental_view", "rental_lead", "whatsapp_click", "phone_click", "directions_click", "website_click", "map_click", "profile_view"] as const;
const Body = z.object({ event: z.enum(EVENTS), entity_type: z.string().max(40).optional(), entity_id: z.string().max(200).optional(), business_id: z.string().max(80).nullable().optional() });

function readCookie(req: Request, name: string): string | null {
  const raw = req.headers.get("cookie") ?? "";
  const m = raw.split(/;\s*/).find((c) => c.startsWith(`${name}=`));
  return m ? decodeURIComponent(m.slice(name.length + 1)) : null;
}

/** Beacon de analítica (clics de contacto, mapa, web). Solo se registra con consentimiento (cookie ca_consent=all). */
export async function POST(req: Request) {
  return withHandler("analytics", async () => {
    if (readCookie(req, "ca_consent") !== "all") return ok({ ok: true, skipped: "sin consentimiento" });
    if (!rateLimit(`analytics:${rateKeyFromRequest(req)}`, 120, 60000)) return fail("Demasiadas peticiones", 429);
    const parsed = Body.safeParse(await req.json().catch(() => null));
    if (!parsed.success) return fail("Evento inválido");
    await track(parsed.data.event as AnalyticsEvent, { entity_type: parsed.data.entity_type, entity_id: parsed.data.entity_id, business_id: parsed.data.business_id ?? null, session_id: readCookie(req, "ca_sid") });
    return ok({ ok: true });
  });
}
