import { ok, PUBLIC_CACHE, withHandler } from "@/lib/api";
import { getRoutes, getTransportSummary } from "@/lib/data/transport";
import { TransportKind } from "@/lib/schemas";

export async function GET(req: Request) {
  return withHandler("transport.routes", async () => {
    const kind = TransportKind.safeParse(new URL(req.url).searchParams.get("kind")).data;
    const [items, summary] = await Promise.all([getRoutes(kind), getTransportSummary()]);
    return ok({ items, count: items.length, feeds_updated_at: summary.feedsUpdatedAt, source: "Generalitat Valenciana (GTFS, CC-BY) / TUCS" }, { cache: PUBLIC_CACHE });
  });
}
