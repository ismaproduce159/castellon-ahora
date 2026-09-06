import { withinRadius, type LatLng } from "@/lib/geo";
import type { Departure, TransportAgency, TransportRoute, TransportStop } from "@/lib/schemas";
import { addDays, gtfsTimeToSeconds, secondsToHHMM, toMadridParts, weekdayOf, type IsoDate } from "@/lib/time";
import { municipalityFromStopName, type ParsedGtfsFeed } from "./parse";

/** Convierte un feed parseado a entidades de dominio (agencias, rutas, paradas). */
export function feedToDomain(feed: ParsedGtfsFeed): { agencies: TransportAgency[]; routes: TransportRoute[]; stops: TransportStop[] } {
  const agencyById = new Map(feed.agencies.map((a) => [a.agency_id, a]));
  const routeById = new Map(feed.routes.map((r) => [r.route_id, r]));
  const tripRoute = new Map(feed.trips.map((t) => [t.trip_id, t.route_id]));

  // paradas → rutas que las sirven ; rutas → municipios
  const stopRoutes = new Map<string, Set<string>>();
  const routeStops = new Map<string, Set<string>>();
  for (const st of feed.stop_times) {
    const rid = tripRoute.get(st.trip_id);
    if (!rid) continue;
    if (!stopRoutes.has(st.stop_id)) stopRoutes.set(st.stop_id, new Set());
    stopRoutes.get(st.stop_id)!.add(rid);
    if (!routeStops.has(rid)) routeStops.set(rid, new Set());
    routeStops.get(rid)!.add(st.stop_id);
  }
  const stopById = new Map(feed.stops.map((s) => [s.stop_id, s]));

  const agencies: TransportAgency[] = feed.agencies.map((a) => ({
    id: `${feed.feed_id}:${a.agency_id}`,
    feed_id: feed.feed_id,
    agency_id: a.agency_id,
    name: a.agency_name,
    url: a.agency_url || null,
    timezone: a.agency_timezone,
    kind: feed.kind_resolver(a.agency_id, feed.routes.find((r) => r.agency_id === a.agency_id) ?? { route_id: "", agency_id: a.agency_id, route_short_name: "", route_long_name: "", route_type: 3 }),
  }));

  const routes: TransportRoute[] = feed.routes.map((r) => {
    const munis = new Set<string>();
    for (const sid of routeStops.get(r.route_id) ?? []) {
      const m = municipalityFromStopName(stopById.get(sid)?.stop_name ?? "");
      if (m) munis.add(m);
    }
    return {
      id: `${feed.feed_id}:${r.route_id}`,
      feed_id: feed.feed_id,
      route_id: r.route_id,
      agency_id: r.agency_id,
      agency_name: agencyById.get(r.agency_id)?.agency_name ?? null,
      short_name: r.route_short_name,
      long_name: r.route_long_name,
      route_type: r.route_type,
      kind: feed.kind_resolver(r.agency_id, r),
      color: r.route_color ? `#${r.route_color}` : null,
      text_color: r.route_text_color ? `#${r.route_text_color}` : null,
      municipalities: [...munis].sort(),
    };
  });

  const stops: TransportStop[] = feed.stops.map((s) => {
    const rids = [...(stopRoutes.get(s.stop_id) ?? [])];
    const firstRoute = rids.map((id) => routeById.get(id)).find(Boolean);
    return {
      id: `${feed.feed_id}:${s.stop_id}`,
      feed_id: feed.feed_id,
      stop_id: s.stop_id,
      name: s.stop_name.replace(/\s*\[[^\]]+\]\s*$/, ""),
      latitude: s.stop_lat,
      longitude: s.stop_lon,
      kind: firstRoute ? feed.kind_resolver(firstRoute.agency_id, firstRoute) : "INTERURBANO",
      municipality: municipalityFromStopName(s.stop_name),
      route_short_names: [...new Set(rids.map((id) => routeById.get(id)?.route_short_name).filter(Boolean) as string[])].sort(),
    };
  });

  return { agencies, routes, stops };
}

/** ¿Está activo un service_id en la fecha civil dada? (calendar + calendar_dates) */
export function isServiceActive(feed: ParsedGtfsFeed, serviceId: string, date: IsoDate): boolean {
  const yyyymmdd = date.replace(/-/g, "");
  const exception = feed.calendar_dates.find((c) => c.service_id === serviceId && c.date === yyyymmdd);
  if (exception) return exception.exception_type === 1;
  const cal = feed.calendar.find((c) => c.service_id === serviceId);
  if (!cal) return false;
  if (yyyymmdd < cal.start_date || yyyymmdd > cal.end_date) return false;
  const wd = weekdayOf(date);
  const days = [cal.sunday, cal.monday, cal.tuesday, cal.wednesday, cal.thursday, cal.friday, cal.saturday];
  return days[wd] === 1;
}

export interface DeparturesOptions {
  now?: Date;
  /** Ventana hacia delante en minutos */
  windowMinutes?: number;
  limit?: number;
}

/**
 * Próximas salidas programadas desde una parada. Considera también los viajes del
 * día anterior con horas > 24:00 (servicios nocturnos).
 */
export function nextDepartures(feed: ParsedGtfsFeed, stopId: string, opts: DeparturesOptions = {}): Departure[] {
  const now = opts.now ?? new Date();
  const windowSec = (opts.windowMinutes ?? 120) * 60;
  const limit = opts.limit ?? 12;
  const parts = toMadridParts(now);
  const nowSec = parts.hour * 3600 + parts.minute * 60 + parts.second;
  const today = parts.isoDate;
  const yesterday = addDays(today, -1);
  const tomorrow = addDays(today, 1);

  const tripById = new Map(feed.trips.map((t) => [t.trip_id, t]));
  const routeById = new Map(feed.routes.map((r) => [r.route_id, r]));
  const activeCache = new Map<string, boolean>();
  const active = (serviceId: string, date: IsoDate) => {
    const k = `${serviceId}|${date}`;
    if (!activeCache.has(k)) activeCache.set(k, isServiceActive(feed, serviceId, date));
    return activeCache.get(k)!;
  };

  const out: Departure[] = [];
  for (const st of feed.stop_times) {
    if (st.stop_id !== stopId) continue;
    const trip = tripById.get(st.trip_id);
    const route = trip && routeById.get(trip.route_id);
    if (!trip || !route) continue;
    const sec = gtfsTimeToSeconds(st.departure_time);
    // Día de servicio de hoy, de ayer (viajes > 24:00) y de mañana (consultas cerca de medianoche)
    const candidates: Array<[IsoDate, number]> = [
      [today, sec],
      [yesterday, sec - 86400],
      [tomorrow, sec + 86400],
    ];
    for (const [date, relSec] of candidates) {
      if (relSec < nowSec - 60 || relSec > nowSec + windowSec) continue;
      if (!active(trip.service_id, date)) continue;
      out.push({
        stop_id: `${feed.feed_id}:${stopId}`,
        route_id: `${feed.feed_id}:${route.route_id}`,
        route_short_name: route.route_short_name,
        route_long_name: route.route_long_name,
        kind: feed.kind_resolver(route.agency_id, route),
        headsign: trip.trip_headsign ?? null,
        trip_id: trip.trip_id,
        time: secondsToHHMM(sec),
        seconds: relSec,
        service_date: date,
        realtime: false,
        delay_seconds: null,
        expected_time: null,
        expected_seconds: null,
        cancelled: false,
      });
    }
  }
  return out.sort((a, b) => a.seconds - b.seconds).slice(0, limit);
}

/** Todas las salidas programadas de una parada en una fecha de servicio concreta (para «próximo día con horario»). */
export function departuresOnDate(feed: ParsedGtfsFeed, stopId: string, date: IsoDate, limit = 14): Departure[] {
  const tripById = new Map(feed.trips.map((t) => [t.trip_id, t]));
  const routeById = new Map(feed.routes.map((r) => [r.route_id, r]));
  const activeCache = new Map<string, boolean>();
  const out: Departure[] = [];
  for (const st of feed.stop_times) {
    if (st.stop_id !== stopId) continue;
    const trip = tripById.get(st.trip_id);
    const route = trip && routeById.get(trip.route_id);
    if (!trip || !route) continue;
    if (!activeCache.has(trip.service_id)) activeCache.set(trip.service_id, isServiceActive(feed, trip.service_id, date));
    if (!activeCache.get(trip.service_id)) continue;
    const sec = gtfsTimeToSeconds(st.departure_time);
    out.push({
      stop_id: `${feed.feed_id}:${stopId}`,
      route_id: `${feed.feed_id}:${route.route_id}`,
      route_short_name: route.route_short_name,
      route_long_name: route.route_long_name,
      kind: feed.kind_resolver(route.agency_id, route),
      headsign: trip.trip_headsign ?? null,
      trip_id: trip.trip_id,
      time: secondsToHHMM(sec),
      seconds: sec,
      service_date: date,
      realtime: false,
      delay_seconds: null,
      expected_time: null,
      expected_seconds: null,
      cancelled: false,
    });
  }
  return out.sort((a, b) => a.seconds - b.seconds).slice(0, limit);
}

export function stopsNear(stops: TransportStop[], center: LatLng, radiusM = 500, limit = 15) {
  return withinRadius(stops, center, radiusM)
    .slice(0, limit)
    .map((x) => ({ ...x.item, distance_m: Math.round(x.distance) }));
}

/** Paradas ordenadas de un viaje representativo de la ruta (para pintar el recorrido). */
export function routeStopSequence(feed: ParsedGtfsFeed, routeId: string): TransportStop[] {
  const trip = feed.trips.find((t) => t.route_id === routeId);
  if (!trip) return [];
  const sts = feed.stop_times.filter((s) => s.trip_id === trip.trip_id).sort((a, b) => a.stop_sequence - b.stop_sequence);
  const stopById = new Map(feed.stops.map((s) => [s.stop_id, s]));
  const route = feed.routes.find((r) => r.route_id === routeId)!;
  return sts
    .map((s) => stopById.get(s.stop_id))
    .filter((s): s is NonNullable<typeof s> => Boolean(s))
    .map((s) => ({
      id: `${feed.feed_id}:${s.stop_id}`,
      feed_id: feed.feed_id,
      stop_id: s.stop_id,
      name: s.stop_name.replace(/\s*\[[^\]]+\]\s*$/, ""),
      latitude: s.stop_lat,
      longitude: s.stop_lon,
      kind: feed.kind_resolver(route.agency_id, route),
      municipality: municipalityFromStopName(s.stop_name),
      route_short_names: [route.route_short_name],
    }));
}

/** Geometría de la ruta (shape del primer viaje con shape, o secuencia de paradas). */
export function routeGeometry(feed: ParsedGtfsFeed, routeId: string): Array<[number, number]> {
  const trip = feed.trips.find((t) => t.route_id === routeId && t.shape_id && feed.shapes.has(t.shape_id));
  if (trip?.shape_id) return feed.shapes.get(trip.shape_id) ?? [];
  return routeStopSequence(feed, routeId).map((s) => [s.longitude, s.latitude]);
}
