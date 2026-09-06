import { fail, ok, rateKeyFromRequest, withHandler } from "@/lib/api";
import { verifyCaptcha } from "@/lib/security/captcha";
import { createRentalAlert } from "@/lib/data/alerts";
import { isHoneypotFilled, rateLimit } from "@/lib/data/leads";

export async function POST(req: Request) {
  return withHandler("rentals.alerts", async () => {
    const body = await req.json().catch(() => null);
    if (!body) return fail("JSON inválido");
    const captcha = await verifyCaptcha(body.captcha_token, req.headers.get("x-forwarded-for")?.split(",")[0]);
    if (!captcha.ok) return fail(captcha.error ?? "Captcha", 422);
    if (isHoneypotFilled(body)) return ok({ ok: true });
    if (!rateLimit(`alerts:${rateKeyFromRequest(req)}`, 5, 60 * 60000)) return fail("Demasiadas alertas. Inténtalo más tarde.", 429);
    const result = await createRentalAlert(body);
    if (!result.ok) return fail(result.error, 422);
    return ok({ ok: true }, { status: 201 });
  });
}
