import { fail, ok, withHandler } from "@/lib/api";
import { applyRealtime } from "@/lib/data/realtime";
import { getDepartures, getStopById } from "@/lib/data/transport";

export const dynamic = "force-dynamic";

/** Próximas salidas de una parada: horario programado (GTFS) con retrasos y cancelaciones de GTFS-RT cuando el operador los publica. */
export async function GET(_req: Request, { params }: RouteContext<"/api/transport/stops/[id]/departures">) {
  return withHandler("transport.departures", async () => {
    const { id } = await params;
    const stop = await getStopById(decodeURIComponent(id));
    if (!stop) return fail("Parada no encontrada", 404);
    const scheduled = await getDepartures(stop.id, { limit: 20, windowMinutes: 240 });
    const { items, realtime, attribution } = await applyRealtime(scheduled, stop);
    return ok({ stop, items, realtime, attribution, note: realtime ? "Horarios programados con retrasos en tiempo real del operador." : "Horarios programados (GTFS); el operador no publica tiempo real.", generated_at: new Date().toISOString() }, { cache: "public, s-maxage=15, stale-while-revalidate=30" });
  });
}
