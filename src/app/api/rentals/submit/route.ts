import { fail, ok, rateKeyFromRequest, withHandler } from "@/lib/api";
import { verifyCaptcha } from "@/lib/security/captcha";
import { rateLimit } from "@/lib/data/leads";
import { submitRental } from "@/lib/data/rentals";
import { getCurrentUser } from "@/lib/supabase/server";

export async function POST(req: Request) {
  return withHandler("rentals.submit", async () => {
    const body = await req.json().catch(() => null);
    if (!body) return fail("JSON inválido");
    const captcha = await verifyCaptcha(body.captcha_token, req.headers.get("x-forwarded-for")?.split(",")[0]);
    if (!captcha.ok) return fail(captcha.error ?? "Captcha", 422);
    if (typeof body.website === "string" && body.website.length > 0) return ok({ id: "honeypot", slug: "", flags: [] }); // bot
    if (!rateLimit(`submit:${rateKeyFromRequest(req)}`, 5, 60 * 60000)) return fail("Has enviado demasiados anuncios. Inténtalo más tarde.", 429);
    const user = await getCurrentUser().catch(() => null);
    try {
      const { listing, flags } = await submitRental(body, { ownerUserId: user?.id ?? null });
      return ok({ id: listing.id, slug: listing.slug, status: listing.status, flags: flags.map((f) => f.code) }, { status: 201 });
    } catch (err) {
      const message = err instanceof Error ? err.message : "Datos inválidos";
      return fail(message.length > 300 ? "Revisa los datos del formulario" : message, 422);
    }
  });
}
