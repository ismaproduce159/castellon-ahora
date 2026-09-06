import { fail, ok, PUBLIC_CACHE, withHandler } from "@/lib/api";
import { getPlaces } from "@/lib/data/places";
import { PlaceQuerySchema } from "@/lib/schemas";

export async function GET(req: Request) {
  return withHandler("places", async () => {
    const parsed = PlaceQuerySchema.safeParse(Object.fromEntries(new URL(req.url).searchParams));
    if (!parsed.success) return fail(parsed.error.issues[0]?.message ?? "Parámetros inválidos");
    const items = await getPlaces(parsed.data);
    return ok({ items, count: items.length }, { cache: PUBLIC_CACHE });
  });
}
