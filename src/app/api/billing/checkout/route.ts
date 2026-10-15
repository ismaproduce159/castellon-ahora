import { z } from "zod";
import { fail, ok, withHandler } from "@/lib/api";
import { getBillingProvider, PLAN_IDS, PRODUCT_IDS } from "@/lib/billing";
import { getOwnedBusinesses } from "@/lib/data/business-owner";
import { APP_URL } from "@/lib/config";
import { getCurrentUser } from "@/lib/supabase/server";
import { nativePlatformFromUserAgent } from "@/lib/native";

const Body = z.object({ product: z.enum([...PRODUCT_IDS, ...PLAN_IDS] as [string, ...string[]]), business_id: z.string() });

/** Inicia un pago para un negocio propio. Con pagos desactivados devuelve 503. */
export async function POST(req: Request) {
  return withHandler("billing.checkout", async () => {
    const billing = getBillingProvider();
    if (!billing.enabled) return fail("Los pagos no están activados todavía", 503);
    // App Store 3.1.1: sin pagos externos desde la app de iOS
    if (nativePlatformFromUserAgent(req.headers.get("user-agent")) === "ios") return fail("Gestiona tu plan desde la web", 403);
    const user = await getCurrentUser();
    if (!user) return fail("Inicia sesión", 401);
    const parsed = Body.safeParse(await req.json().catch(() => null));
    if (!parsed.success) return fail("Datos inválidos");
    const owned = await getOwnedBusinesses(user.id, user.email);
    if (!owned.some((b) => b.id === parsed.data.business_id)) return fail("No autorizado para este negocio", 403);
    const session = await billing.createCheckout({ product: parsed.data.product as Parameters<typeof billing.createCheckout>[0]["product"], businessId: parsed.data.business_id, customerEmail: user.email, successUrl: `${APP_URL}/business-dashboard?checkout=ok`, cancelUrl: `${APP_URL}/business-dashboard?checkout=cancel` });
    return ok({ url: session.url, id: session.id });
  });
}
