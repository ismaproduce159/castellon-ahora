import { ok, withHandler } from "@/lib/api";
import { suggestAddresses } from "@/lib/data/addresses";
import { searchAll } from "@/lib/data/search";

export const dynamic = "force-dynamic";

/**
 * GET /api/suggest?q= — autocompletado del buscador: direcciones oficiales (Catastro), paradas,
 * lugares, eventos, playas, promociones. Pensado para llamarse en cada pulsación (≥ 2 letras).
 */
export async function GET(req: Request) {
  return withHandler("suggest", async () => {
    const q = (new URL(req.url).searchParams.get("q") ?? "").trim().slice(0, 80);
    if (q.length < 2) return ok({ q, addresses: [], results: [] }, { cache: "public, s-maxage=300" });
    const [addresses, results] = await Promise.all([suggestAddresses(q, 5).catch(() => []), searchAll(q, 8).catch(() => [])]);
    return ok({ q, addresses, results }, { cache: "public, s-maxage=120, stale-while-revalidate=600" });
  });
}
