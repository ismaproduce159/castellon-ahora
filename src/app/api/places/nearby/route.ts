import { fail, ok, SHORT_CACHE, withHandler } from "@/lib/api";
import { getPlacesNearby } from "@/lib/data/places";
import { NearbyQuerySchema } from "@/lib/schemas";

export async function GET(req: Request) {
  return withHandler("places.nearby", async () => {
    const parsed = NearbyQuerySchema.safeParse(Object.fromEntries(new URL(req.url).searchParams));
    if (!parsed.success) return fail("Indica lat y lng válidos");
    const items = await getPlacesNearby(parsed.data);
    return ok({ items, count: items.length, radius_m: parsed.data.radius }, { cache: SHORT_CACHE });
  });
}
