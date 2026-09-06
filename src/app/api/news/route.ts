import { ok, PUBLIC_CACHE, withHandler } from "@/lib/api";
import { getNews, getNewsLastSync } from "@/lib/data/news";

export async function GET(req: Request) {
  return withHandler("news", async () => {
    const sp = new URL(req.url).searchParams;
    const [items, last_sync] = await Promise.all([getNews({ limit: Math.min(Number(sp.get("limit") ?? 20), 100), topic: sp.get("topic") ?? undefined, prioritized: sp.get("prioritized") === "1" }), getNewsLastSync()]);
    return ok({ items, count: items.length, last_sync, source: "Ayuntamiento de Castelló" }, { cache: PUBLIC_CACHE });
  });
}
