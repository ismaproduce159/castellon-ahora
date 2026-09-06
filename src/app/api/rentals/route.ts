import { fail, ok, SHORT_CACHE, withHandler } from "@/lib/api";
import { listRentals } from "@/lib/data/rentals";
import { RentalFiltersSchema } from "@/lib/schemas";

export async function GET(req: Request) {
  return withHandler("rentals", async () => {
    const parsed = RentalFiltersSchema.safeParse(Object.fromEntries(new URL(req.url).searchParams));
    if (!parsed.success) return fail(parsed.error.issues[0]?.message ?? "Parámetros inválidos");
    return ok(await listRentals(parsed.data), { cache: SHORT_CACHE });
  });
}
