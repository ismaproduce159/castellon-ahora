import { fail, ok, SHORT_CACHE, withHandler } from "@/lib/api";
import { getDepartures, getStopById } from "@/lib/data/transport";

export async function GET(_req: Request, { params }: RouteContext<"/api/transport/stops/[id]/departures">) {
  return withHandler("transport.departures", async () => {
    const { id } = await params;
    const stop = await getStopById(decodeURIComponent(id));
    if (!stop) return fail("Parada no encontrada", 404);
    const items = await getDepartures(stop.id, { limit: 20, windowMinutes: 240 });
    return ok({ stop, items, realtime: false, note: "Horarios programados (GTFS); no incluye tiempo real." }, { cache: SHORT_CACHE });
  });
}
