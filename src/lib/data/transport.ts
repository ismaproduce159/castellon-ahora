import "server-only";
import type { LatLng } from "@/lib/geo";
import { logger } from "@/lib/logger";
import { DepartureSchema, RouteSchema, StopSchema, TransportAlertSchema, type Departure, type TransportAlert, type TransportKind, type TransportRoute, type TransportStop } from "@/lib/schemas";
import { nextDepartures, departuresOnDate, routeGeometry, routeStopSequence, stopsNear as stopsNearFeed } from "@/lib/sources/gtfs/query";
import { normalizeForSearch } from "@/lib/text";
import { secondsToHHMM, toMadridParts, addDays } from "@/lib/time";
import { getSupabaseAdmin } from "@/lib/supabase/admin";
import { memo, TTL } from "./cache";
import { getMemoryStore } from "./memory-store";
import { ensureFresh, ensureFreshDb, isDbMode } from "./sync";
import { parseRow, parseRows } from "./util";

async function ensureFeeds(): Promise<void> {
  if (isDbMode()) return;
  await Promise.all([ensureFresh("gtfs_gva", 1440), ensureFresh("gtfs_urban", 1440), ensureFresh("gtfs_renfe", 1440)]);
}

export async function getRoutes(kind?: TransportKind): Promise<TransportRoute[]> {
  let routes: TransportRoute[];
  if (isDbMode()) {
    routes = await memo("transport:routes", TTL.long, async () => {
      const { data, error } = await getSupabaseAdmin()!.from("transport_routes").select("*").limit(2000);
      if (error) throw new Error(error.message);
      return parseRows(RouteSchema, data, "routes");
    });
  } else {
    await ensureFeeds();
    routes = [...getMemoryStore().routes.values()];
  }
  const kindOrder: Record<TransportKind, number> = { URBANO: 0, TRAM: 1, INTERURBANO: 2, CERCANIAS: 3 };
  // Renfe publica una ruta por variante/sentido (decenas de "C6"): se muestra una por línea,
  // eligiendo primero la variante cuyo nombre cita Castelló o València
  const seenCercanias = new Set<string>();
  const local = (r: TransportRoute) => (/castell|val[eè]ncia/i.test(r.long_name) ? 0 : 1);
  return [...routes]
    .sort((a, b) => (a.kind === "CERCANIAS" && b.kind === "CERCANIAS" ? local(a) - local(b) : 0))
    .filter((r) => !kind || r.kind === kind)
    .filter((r) => {
      if (r.kind !== "CERCANIAS") return true;
      if (seenCercanias.has(r.short_name)) return false;
      seenCercanias.add(r.short_name);
      return true;
    })
    .sort((a, b) => kindOrder[a.kind] - kindOrder[b.kind] || a.short_name.localeCompare(b.short_name, "es", { numeric: true }));
}

export async function getRouteById(id: string): Promise<{ route: TransportRoute; stops: TransportStop[]; geometry: Array<[number, number]> } | null> {
  if (isDbMode()) {
    const db = getSupabaseAdmin()!;
    const route = parseRow(RouteSchema, (await db.from("transport_routes").select("*").eq("id", id).maybeSingle()).data, "route");
    if (!route) return null;
    const { data: trip } = await db.from("transport_trips").select("id, shape_id").eq("route_id", id).limit(1).maybeSingle();
    let stops: TransportStop[] = [];
    let geometry: Array<[number, number]> = [];
    if (trip) {
      const t = trip as { id: string; shape_id: string | null };
      const { data: sts } = await db.from("transport_stop_times").select("stop_id, stop_sequence").eq("trip_id", t.id).order("stop_sequence");
      const ids = ((sts ?? []) as Array<{ stop_id: string }>).map((s) => s.stop_id);
      if (ids.length) {
        const { data: stopRows } = await db.from("transport_stops").select("*").in("id", ids);
        const byId = new Map(parseRows(StopSchema, stopRows, "stops").map((s) => [s.id, s]));
        stops = ids.map((i) => byId.get(i)).filter((s): s is TransportStop => Boolean(s));
      }
      if (t.shape_id) {
        const { data: shape } = await db.from("transport_shapes").select("geometry").eq("id", `${route.feed_id}:${t.shape_id}`).maybeSingle();
        geometry = ((shape as { geometry?: { coordinates?: Array<[number, number]> } } | null)?.geometry?.coordinates ?? []) as Array<[number, number]>;
      }
      if (!geometry.length) geometry = stops.map((s) => [s.longitude, s.latitude]);
    }
    return { route, stops, geometry };
  }
  await ensureFeeds();
  const store = getMemoryStore();
  const route = store.routes.get(id);
  if (!route) return null;
  const feed = store.feeds.get(route.feed_id);
  if (!feed) return { route, stops: [], geometry: [] };
  return { route, stops: routeStopSequence(feed, route.route_id), geometry: routeGeometry(feed, route.route_id) };
}

export async function getStops(opts: { q?: string; kind?: TransportKind; limit?: number } = {}): Promise<TransportStop[]> {
  const limit = opts.limit ?? 50;
  const q = opts.q ? normalizeForSearch(opts.q) : null;
  let stops: TransportStop[];
  if (isDbMode()) {
    const db = getSupabaseAdmin()!;
    let sel = db.from("transport_stops").select("*").limit(q ? 200 : limit).order("name");
    if (opts.kind) sel = sel.eq("kind", opts.kind);
    if (opts.q) sel = sel.ilike("name", `%${opts.q}%`);
    const { data, error } = await sel;
    if (error) throw new Error(error.message);
    stops = parseRows(StopSchema, data, "stops");
  } else {
    await ensureFeeds();
    stops = [...getMemoryStore().stops.values()].filter((s) => !opts.kind || s.kind === opts.kind);
  }
  return stops
    .filter((s) => !q || normalizeForSearch(`${s.name} ${s.municipality ?? ""}`).includes(q))
    .sort((a, b) => a.name.localeCompare(b.name))
    .slice(0, limit);
}

export async function getStopById(id: string): Promise<TransportStop | null> {
  if (isDbMode()) {
    const { data } = await getSupabaseAdmin()!.from("transport_stops").select("*").eq("id", id).maybeSingle();
    return parseRow(StopSchema, data, "stop");
  }
  await ensureFeeds();
  return getMemoryStore().stops.get(id) ?? null;
}

export async function getDepartures(stopId: string, opts: { limit?: number; windowMinutes?: number } = {}): Promise<Departure[]> {
  const limit = opts.limit ?? 12;
  const windowMinutes = opts.windowMinutes ?? 180;
  if (isDbMode()) {
    const parts = toMadridParts();
    const fromSec = parts.hour * 3600 + parts.minute * 60;
    const { data, error } = await getSupabaseAdmin()!.rpc("transport_departures", { p_stop_id: stopId, p_service_date: parts.isoDate.replace(/-/g, ""), p_from_seconds: fromSec, p_window_seconds: windowMinutes * 60, max_rows: limit });
    if (error) throw new Error(error.message);
    const rows = (data ?? []) as Array<{ route_id: string; route_short_name: string; route_long_name: string; kind: TransportKind; headsign: string | null; trip_id: string; departure_time: string; seconds: number }>;
    return parseRows(
      DepartureSchema,
      rows.map((r) => ({ stop_id: stopId, route_id: r.route_id, route_short_name: r.route_short_name, route_long_name: r.route_long_name, kind: r.kind, headsign: r.headsign, trip_id: r.trip_id, time: secondsToHHMM(r.seconds), seconds: r.seconds, service_date: parts.isoDate, realtime: false })),
      "departures",
    );
  }
  await ensureFeeds();
  const store = getMemoryStore();
  const stop = store.stops.get(stopId);
  if (!stop) return [];
  const feed = store.feeds.get(stop.feed_id);
  if (!feed) return [];
  return nextDepartures(feed, stop.stop_id, { limit, windowMinutes });
}

/**
 * Si hoy no hay salidas programadas (p. ej. el feed oficial no recoge servicio ese día), busca el
 * próximo día con horario (hasta 7 días) para no mostrar un «sin salidas» engañoso.
 */
export async function getNextServiceDepartures(stopId: string, opts: { limit?: number; days?: number } = {}): Promise<{ items: Departure[]; service_date: string; reason: "later_today" | "ended" | "no_service" } | null> {
  const limit = opts.limit ?? 14;
  const parts = toMadridParts();
  const today = parts.isoDate;
  const nowSec = parts.hour * 3600 + parts.minute * 60;
  // ¿Hubo servicio hoy (aunque ya haya pasado)? Cambia el mensaje: «ha terminado» frente a «el feed no recoge hoy»
  let hadToday = false;
  if (isDbMode()) {
    const { data } = await getSupabaseAdmin()!.rpc("transport_departures", { p_stop_id: stopId, p_service_date: today.replace(/-/g, ""), p_from_seconds: 60, p_window_seconds: 30 * 3600, max_rows: 1 });
    hadToday = Array.isArray(data) && data.length > 0;
  } else {
    await ensureFeeds();
    const st = getMemoryStore().stops.get(stopId);
    const fd = st ? getMemoryStore().feeds.get(st.feed_id) : null;
    hadToday = Boolean(st && fd && departuresOnDate(fd, st.stop_id, today, 1).length);
  }
  const laterReason = hadToday ? ("ended" as const) : ("no_service" as const);
  // d = 0: el resto de hoy más allá de la ventana habitual (p. ej. de madrugada, antes del primer servicio)
  for (let d = 0; d <= (opts.days ?? 7); d++) {
    const date = addDays(today, d);
    const reason = d === 0 ? ("later_today" as const) : laterReason;
    const fromSeconds = d === 0 ? nowSec : 60;
    if (isDbMode()) {
      const { data, error } = await getSupabaseAdmin()!.rpc("transport_departures", { p_stop_id: stopId, p_service_date: date.replace(/-/g, ""), p_from_seconds: fromSeconds, p_window_seconds: 30 * 3600, max_rows: limit });
      if (error) throw new Error(error.message);
      const rows = (data ?? []) as Array<{ route_id: string; route_short_name: string; route_long_name: string; kind: TransportKind; headsign: string | null; trip_id: string; departure_time: string; seconds: number }>;
      if (rows.length) {
        return {
          service_date: date,
          reason,
          items: parseRows(DepartureSchema, rows.map((r) => ({ stop_id: stopId, route_id: r.route_id, route_short_name: r.route_short_name, route_long_name: r.route_long_name, kind: r.kind, headsign: r.headsign, trip_id: r.trip_id, time: secondsToHHMM(r.seconds), seconds: r.seconds, service_date: date, realtime: false })), "departures"),
        };
      }
      continue;
    }
    await ensureFeeds();
    const store = getMemoryStore();
    const stop = store.stops.get(stopId);
    const feed = stop ? store.feeds.get(stop.feed_id) : null;
    if (!stop || !feed) return null;
    const items = departuresOnDate(feed, stop.stop_id, date, limit + 200).filter((x) => x.seconds >= fromSeconds).slice(0, limit);
    if (items.length) return { items, service_date: date, reason };
  }
  return null;
}

export async function getStopsNear(center: LatLng, radiusM = 500, limit = 15): Promise<Array<TransportStop & { distance_m: number }>> {
  if (isDbMode()) {
    const db = getSupabaseAdmin()!;
    const { data, error } = await db.rpc("stops_near", { lat: center.latitude, lng: center.longitude, radius_m: radiusM, max_rows: limit });
    if (error) throw new Error(error.message);
    const rows = (data ?? []) as Array<{ id: string; distance_m: number }>;
    if (!rows.length) return [];
    const { data: stops } = await db.from("transport_stops").select("*").in("id", rows.map((r) => r.id));
    const byId = new Map(parseRows(StopSchema, stops, "stops").map((s) => [s.id, s]));
    return rows.filter((r) => byId.has(r.id)).map((r) => ({ ...byId.get(r.id)!, distance_m: Math.round(r.distance_m) }));
  }
  await ensureFeeds();
  return stopsNearFeed([...getMemoryStore().stops.values()], center, radiusM, limit);
}

export async function getTransportAlerts(kind?: TransportKind): Promise<TransportAlert[]> {
  try {
    let alerts: TransportAlert[];
    if (isDbMode()) {
      await Promise.all([ensureFreshDb("tucs_alerts", 30), ensureFreshDb("renfe_alerts", 30)]);
      alerts = await memo("transport:alerts", TTL.short, async () => {
        const { data, error } = await getSupabaseAdmin()!.from("transport_alerts").select("*").order("published_at", { ascending: false }).limit(100);
        if (error) throw new Error(error.message);
        return parseRows(TransportAlertSchema, data, "alerts");
      });
    } else {
      await Promise.all([ensureFresh("tucs_alerts", 30), ensureFresh("renfe_alerts", 30)]);
      alerts = [...getMemoryStore().alerts.values()];
    }
    const now = Date.now();
    return alerts
      .filter((a) => !kind || a.kind === kind)
      .filter((a) => !a.valid_until || new Date(a.valid_until).getTime() >= now - 86400000)
      .sort((a, b) => (b.published_at ?? b.valid_from ?? "").localeCompare(a.published_at ?? a.valid_from ?? ""));
  } catch (err) {
    logger.error("alerts.failed", { error: String(err) });
    return [];
  }
}

export async function getTransportSummary(): Promise<{ counts: Record<TransportKind, number>; urbanAvailable: boolean; feedsUpdatedAt: string | null }> {
  const routes = await getRoutes();
  const counts: Record<TransportKind, number> = { URBANO: 0, INTERURBANO: 0, TRAM: 0, CERCANIAS: 0 };
  for (const r of routes) counts[r.kind]++;
  let feedsUpdatedAt: string | null = null;
  if (isDbMode()) {
    const { data } = await getSupabaseAdmin()!.from("source_sync_runs").select("finished_at").in("source_id", ["gtfs_gva", "gtfs_urban"]).eq("status", "SUCCESS").order("started_at", { ascending: false }).limit(1).maybeSingle();
    feedsUpdatedAt = (data as { finished_at: string | null } | null)?.finished_at ?? null;
  } else {
    const t = getMemoryStore().syncedAt.get("gtfs_gva");
    feedsUpdatedAt = t ? new Date(t).toISOString() : null;
  }
  return { counts, urbanAvailable: counts.URBANO > 0, feedsUpdatedAt };
}
