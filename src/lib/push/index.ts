import "server-only";
import { z } from "zod";
import { logger } from "@/lib/logger";
import { getSupabaseAdmin } from "@/lib/supabase/admin";
import { isDbMode } from "@/lib/data/sync";

/**
 * Web push (§80): suscripciones VAPID. Activo solo con NEXT_PUBLIC_VAPID_PUBLIC_KEY + VAPID_PRIVATE_KEY.
 * Envío únicamente a suscriptores que hayan aceptado (opt-in en /cuenta); topics: rentals, promotions, events.
 */
export const PushSubscriptionSchema = z.object({
  endpoint: z.string().url(),
  keys: z.object({ p256dh: z.string().min(10), auth: z.string().min(5) }),
  topics: z.array(z.enum(["rentals", "promotions", "events"])).default(["rentals", "promotions", "events"]),
});

export function isPushEnabled(): boolean {
  return Boolean(process.env.NEXT_PUBLIC_VAPID_PUBLIC_KEY && process.env.VAPID_PRIVATE_KEY);
}

declare global {
  var __castellonPush: Array<{ endpoint: string; p256dh: string; auth: string; user_id: string | null; topics: string[] }> | undefined;
}
const memory = () => (globalThis.__castellonPush ??= []);

export async function saveSubscription(input: unknown, userId: string | null): Promise<{ ok: true } | { ok: false; error: string }> {
  const parsed = PushSubscriptionSchema.safeParse(input);
  if (!parsed.success) return { ok: false, error: "Suscripción inválida" };
  const row = { endpoint: parsed.data.endpoint, p256dh: parsed.data.keys.p256dh, auth: parsed.data.keys.auth, user_id: userId, topics: parsed.data.topics };
  if (isDbMode()) {
    const { error } = await getSupabaseAdmin()!.from("push_subscriptions").upsert(row, { onConflict: "endpoint" });
    if (error) return { ok: false, error: error.message };
  } else {
    const list = memory();
    const i = list.findIndex((s) => s.endpoint === row.endpoint);
    if (i >= 0) list[i] = row;
    else list.push(row);
  }
  return { ok: true };
}

export async function removeSubscription(endpoint: string): Promise<void> {
  if (isDbMode()) await getSupabaseAdmin()!.from("push_subscriptions").delete().eq("endpoint", endpoint);
  else globalThis.__castellonPush = memory().filter((s) => s.endpoint !== endpoint);
}

/** Envía una notificación a los suscriptores de un tema. Devuelve enviados; elimina suscripciones caducadas. */
export async function sendPush(topic: "rentals" | "promotions" | "events", payload: { title: string; body: string; url: string }): Promise<number> {
  if (!isPushEnabled()) return 0;
  const webpush = (await import("web-push")).default;
  webpush.setVapidDetails(process.env.VAPID_SUBJECT || "mailto:contacto@example.com", process.env.NEXT_PUBLIC_VAPID_PUBLIC_KEY!, process.env.VAPID_PRIVATE_KEY!);
  let subs: Array<{ endpoint: string; p256dh: string; auth: string }>;
  if (isDbMode()) {
    const { data } = await getSupabaseAdmin()!.from("push_subscriptions").select("endpoint, p256dh, auth").contains("topics", [topic]).limit(5000);
    subs = (data ?? []) as typeof subs;
  } else subs = memory().filter((s) => s.topics.includes(topic));
  let sent = 0;
  for (const s of subs) {
    try {
      await webpush.sendNotification({ endpoint: s.endpoint, keys: { p256dh: s.p256dh, auth: s.auth } }, JSON.stringify(payload), { TTL: 3600 });
      sent++;
    } catch (err) {
      const status = (err as { statusCode?: number }).statusCode;
      if (status === 404 || status === 410) await removeSubscription(s.endpoint);
      else logger.warn("push.failed", { status, error: String(err).slice(0, 120) });
    }
  }
  logger.info("push.sent", { topic, sent, total: subs.length });
  return sent;
}
