import { ok, SHORT_CACHE, withHandler } from "@/lib/api";
import { listActivePromotions } from "@/lib/data/promotions";

export async function GET() {
  return withHandler("promotions.active", async () => {
    const items = await listActivePromotions({ limit: 8, webExclusiveOnly: true });
    return ok({ items, count: items.length }, { cache: SHORT_CACHE });
  });
}
