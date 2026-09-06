import { fail, ok, PUBLIC_CACHE, withHandler } from "@/lib/api";
import { getEvents, getEventsLastSync } from "@/lib/data/events";
import { EventQuerySchema } from "@/lib/schemas";

export async function GET(req: Request) {
  return withHandler("events", async () => {
    const params = Object.fromEntries(new URL(req.url).searchParams);
    const parsed = EventQuerySchema.safeParse(params);
    if (!parsed.success) return fail(parsed.error.issues[0]?.message ?? "Parámetros inválidos");
    const [items, last_sync] = await Promise.all([getEvents(parsed.data), getEventsLastSync()]);
    return ok({ items, count: items.length, source: "Castelló Turismo / Ayuntamiento de Castelló", last_sync }, { cache: PUBLIC_CACHE });
  });
}
