import { ok, PUBLIC_CACHE, withHandler } from "@/lib/api";
import { getWeekendEvents } from "@/lib/data/events";
import { getTodayInCastellon } from "@/lib/time";

export async function GET() {
  return withHandler("events.weekend", async () => {
    const items = await getWeekendEvents(100);
    return ok({ range: getTodayInCastellon().weekend, items, count: items.length }, { cache: PUBLIC_CACHE });
  });
}
