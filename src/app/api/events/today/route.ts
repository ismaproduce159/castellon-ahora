import { ok, PUBLIC_CACHE, withHandler } from "@/lib/api";
import { getTodayEvents } from "@/lib/data/events";
import { getTodayInCastellon } from "@/lib/time";

export async function GET() {
  return withHandler("events.today", async () => {
    const items = await getTodayEvents(100);
    return ok({ date: getTodayInCastellon().today, items, count: items.length }, { cache: PUBLIC_CACHE });
  });
}
