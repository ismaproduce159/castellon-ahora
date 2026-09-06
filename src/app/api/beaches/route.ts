import { ok, PUBLIC_CACHE, withHandler } from "@/lib/api";
import { getBeaches } from "@/lib/data/beaches";

export async function GET() {
  return withHandler("beaches", async () => ok({ items: await getBeaches() }, { cache: PUBLIC_CACHE }));
}
