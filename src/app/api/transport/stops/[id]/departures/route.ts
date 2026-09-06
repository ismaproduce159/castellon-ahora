import { fail, ok, withHandler } from "@/lib/api";
import { applyRealtime } from "@/lib/data/realtime";
import { getDepartures, getNextServiceDepartures, getStopById } from "@/lib/data/transport";
import { toMadridParts } from "@/lib/time";

export const dynamic = "force-dynamic";

/** Próximas salidas de una parada: horario programado (GTFS) con retrasos y cancelaciones de GTFS-RT cuando el operador los publica. */
export async function GET(_req: Request, { params }: RouteContext<"/api/transport/stops/[id]/departures">) {
  return withHandler("transport.departures", async () => {
    const { id } = await params;
    const stop = await getStopById(decodeURIComponent(id));
    if (!stop) return fail("Parada no encontrada", 404);
    const scheduled = await getDepartures(stop.id, { limit: 20, windowMinutes: 240 });
    const { items, realtime, attribution } = await applyRealtime(scheduled, stop);
    const today = toMadridParts().isoDate;
    // Sin salidas hoy: ¿tiene horario otro día? (el feed oficial puede no recoger el servicio de hoy)
    const next = items.length || realtime ? null : await getNextServiceDepartures(stop.id, { limit: 14 }).catch(() => null);
    return ok(
      {
        stop,
        items: next ? next.items : items,
        service_date: next ? next.service_date : today,
        future_day: Boolean(next),
        future_reason: next?.reason ?? null,
        realtime,
        attribution,
        note: next ? (next.reason === "later_today" ? "Sin salidas en las próximas horas; se muestran las siguientes de hoy." : next.reason === "ended" ? `El servicio de hoy ya ha terminado en esta parada; se muestran las primeras salidas de ${next.service_date}.` : `Hoy el horario oficial no recoge servicio en esta parada; se muestra el próximo día con horario (${next.service_date}).`) : realtime ? "Horarios programados con retrasos en tiempo real del operador." : "Horarios programados (GTFS); el operador no publica tiempo real.",
        generated_at: new Date().toISOString(),
      },
      { cache: "public, s-maxage=15, stale-while-revalidate=30" },
    );
  });
}
