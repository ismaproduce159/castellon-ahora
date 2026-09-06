import { ok, SHORT_CACHE, withHandler } from "@/lib/api";
import { listActivePromotions } from "@/lib/data/promotions";

export async function GET(req: Request) {
  return withHandler("promotions", async () => {
    const sp = new URL(req.url).searchParams;
    const items = await listActivePromotions({ limit: Math.min(Number(sp.get("limit") ?? 40), 200), district: sp.get("district") ?? undefined, category: sp.get("category") ?? undefined });
    return ok({ items, count: items.length }, { cache: SHORT_CACHE });
  });
}
