import { fail, ok, SHORT_CACHE, withHandler } from "@/lib/api";
import { searchAll } from "@/lib/data/search";

export async function GET(req: Request) {
  return withHandler("search", async () => {
    const q = (new URL(req.url).searchParams.get("q") ?? "").trim().slice(0, 100);
    if (q.length < 2) return fail("Indica al menos 2 caracteres");
    const items = await searchAll(q, 40);
    return ok({ q, items, count: items.length }, { cache: SHORT_CACHE });
  });
}
