import { fail, ok, rateKeyFromRequest, withHandler } from "@/lib/api";
import { verifyCaptcha } from "@/lib/security/captcha";
import { createBusinessClaim } from "@/lib/data/businesses";
import { isHoneypotFilled, rateLimit } from "@/lib/data/leads";
import { getCurrentUser } from "@/lib/supabase/server";
import { notifyClaim } from "@/lib/notifications";
import { getPlaceById } from "@/lib/data/places";

export async function POST(req: Request) {
  return withHandler("business.claims", async () => {
    const body = await req.json().catch(() => null);
    if (!body) return fail("JSON inválido");
    const captcha = await verifyCaptcha(body.captcha_token, req.headers.get("x-forwarded-for")?.split(",")[0]);
    if (!captcha.ok) return fail(captcha.error ?? "Captcha", 422);
    if (isHoneypotFilled(body)) return ok({ ok: true });
    if (!rateLimit(`claims:${rateKeyFromRequest(req)}`, 5, 60 * 60000)) return fail("Demasiadas solicitudes. Inténtalo más tarde.", 429);
    const user = await getCurrentUser().catch(() => null);
    const result = await createBusinessClaim(body, user?.id ?? null);
    if (!result.ok) return fail(result.error, 422);
    const place = result.claim.place_id ? await getPlaceById(result.claim.place_id) : null;
    await notifyClaim(result.claim, place?.name ?? null);
    return ok({ ok: true, id: result.claim.id }, { status: 201 });
  });
}
