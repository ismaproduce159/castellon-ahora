import { fail, ok, SHORT_CACHE, withHandler } from "@/lib/api";
import { getRentalBySlug, publicLocation } from "@/lib/data/rentals";

export async function GET(_req: Request, { params }: RouteContext<"/api/rentals/[slug]">) {
  return withHandler("rentals.detail", async () => {
    const { slug } = await params;
    const rental = await getRentalBySlug(slug);
    if (!rental) return fail("Anuncio no encontrado", 404);
    return ok({ rental: publicLocation(rental) }, { cache: SHORT_CACHE });
  });
}
