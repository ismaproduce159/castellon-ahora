import { fail, ok, PUBLIC_CACHE, SHORT_CACHE, withHandler } from "@/lib/api";
import { getStops, getStopsNear } from "@/lib/data/transport";
import { StopsNearQuerySchema, TransportKind } from "@/lib/schemas";

export async function GET(req: Request) {
  return withHandler("transport.stops", async () => {
    const sp = new URL(req.url).searchParams;
    if (sp.has("lat")) {
      const parsed = StopsNearQuerySchema.safeParse(Object.fromEntries(sp));
      if (!parsed.success) return fail("Indica lat y lng válidos");
      const items = await getStopsNear({ latitude: parsed.data.lat, longitude: parsed.data.lng }, parsed.data.radius, parsed.data.limit);
      return ok({ items, count: items.length }, { cache: SHORT_CACHE });
    }
    const items = await getStops({ q: sp.get("q") ?? undefined, kind: TransportKind.safeParse(sp.get("kind")).data, limit: Math.min(Number(sp.get("limit") ?? 50), 200) });
    return ok({ items, count: items.length }, { cache: PUBLIC_CACHE });
  });
}
