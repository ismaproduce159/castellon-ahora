import { fail, ok, SHORT_CACHE, withHandler } from "@/lib/api";
import { getRentalsNearby } from "@/lib/data/rentals";
import { NearbyQuerySchema } from "@/lib/schemas";

export async function GET(req: Request) {
  return withHandler("rentals.nearby", async () => {
    const parsed = NearbyQuerySchema.safeParse({ radius: 3000, ...Object.fromEntries(new URL(req.url).searchParams) });
    if (!parsed.success) return fail("Indica lat y lng válidos");
    const items = await getRentalsNearby({ latitude: parsed.data.lat, longitude: parsed.data.lng }, parsed.data.radius, parsed.data.limit);
    return ok({ items, count: items.length, radius_m: parsed.data.radius }, { cache: SHORT_CACHE });
  });
}
