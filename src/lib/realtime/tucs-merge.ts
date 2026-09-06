import type { Departure, TransportKind } from "@/lib/schemas";
import { secondsToHHMM } from "@/lib/time";
import type { TucsArrival } from "./tucs-live";

/** Ventana máxima para asociar una llegada en directo a una salida programada de la misma línea. */
const MATCH_WINDOW_SEC = 25 * 60;

export interface RouteRef { id: string; short_name: string; long_name: string; kind: TransportKind }

const normLine = (s: string) => s.replace(/\s+/g, "").toUpperCase();

/** Segundos desde medianoche de una llegada: por minutos (preferente) o por hora HH:MM. */
export function arrivalSeconds(a: TucsArrival, nowSec: number): number | null {
  if (a.minutes !== null) return nowSec + a.minutes * 60;
  if (a.time) {
    const [h, m] = a.time.split(":").map(Number);
    if (Number.isFinite(h) && Number.isFinite(m)) {
      let sec = h * 3600 + m * 60;
      if (sec < nowSec - 6 * 3600) sec += 86400; // pasada la medianoche
      return sec;
    }
  }
  return null;
}

/**
 * Cruza las llegadas en directo de tucs.es con las salidas programadas de la parada:
 * cada llegada se asocia a la salida de su línea con hora más cercana (≤ 25 min) y marca el retraso;
 * las que no casan se añaden como salidas en directo sin viaje asociado.
 */
export function mergeTucsArrivals(scheduled: Departure[], arrivals: TucsArrival[], nowSec: number, routes: RouteRef[], stopId: string, serviceDate: string): { items: Departure[]; matched: number; added: number } {
  const used = new Set<number>();
  const items = scheduled.map((d) => ({ ...d }));
  let matched = 0;
  let added = 0;
  const byLine = new Map(routes.map((r) => [normLine(r.short_name), r]));
  arrivals.forEach((a, idx) => {
    const expected = arrivalSeconds(a, nowSec);
    if (expected === null) return;
    const line = normLine(a.line);
    let best = -1;
    let bestDiff = Infinity;
    items.forEach((d, i) => {
      if (used.has(i) || normLine(d.route_short_name) !== line) return;
      const diff = Math.abs(d.seconds - expected);
      if (diff < bestDiff) {
        bestDiff = diff;
        best = i;
      }
    });
    if (best >= 0 && bestDiff <= MATCH_WINDOW_SEC) {
      used.add(best);
      const d = items[best];
      items[best] = { ...d, realtime: true, delay_seconds: expected - d.seconds, expected_seconds: expected, expected_time: secondsToHHMM(expected), headsign: d.headsign ?? a.destination };
      matched++;
      return;
    }
    const route = byLine.get(line);
    items.push({
      stop_id: stopId,
      route_id: route?.id ?? `urban:${line}`,
      route_short_name: route?.short_name ?? a.line,
      route_long_name: route?.long_name ?? a.destination ?? a.line,
      kind: route?.kind ?? "URBANO",
      headsign: a.destination,
      trip_id: `tucs-live:${line}:${idx}`,
      time: secondsToHHMM(expected),
      seconds: expected,
      service_date: serviceDate,
      realtime: true,
      delay_seconds: null,
      expected_seconds: expected,
      expected_time: secondsToHHMM(expected),
      cancelled: false,
    });
    added++;
  });
  items.sort((x, y) => (x.expected_seconds ?? x.seconds) - (y.expected_seconds ?? y.seconds));
  return { items, matched, added };
}
