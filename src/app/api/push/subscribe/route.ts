import { fail, ok, rateKeyFromRequest, withHandler } from "@/lib/api";
import { rateLimit } from "@/lib/data/leads";
import { isPushEnabled, removeSubscription, saveSubscription } from "@/lib/push";
import { getCurrentUser } from "@/lib/supabase/server";

export async function POST(req: Request) {
  return withHandler("push.subscribe", async () => {
    if (!isPushEnabled()) return fail("Notificaciones push no activadas", 503);
    if (!rateLimit(`push:${rateKeyFromRequest(req)}`, 20, 60 * 60000)) return fail("Demasiadas peticiones", 429);
    const user = await getCurrentUser().catch(() => null);
    const r = await saveSubscription(await req.json().catch(() => null), user?.id ?? null);
    return r.ok ? ok({ ok: true }, { status: 201 }) : fail(r.error, 422);
  });
}

export async function DELETE(req: Request) {
  return withHandler("push.unsubscribe", async () => {
    const body = (await req.json().catch(() => null)) as { endpoint?: string } | null;
    if (!body?.endpoint) return fail("Falta endpoint");
    await removeSubscription(body.endpoint);
    return ok({ ok: true });
  });
}
