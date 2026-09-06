import "server-only";
import { logger } from "@/lib/logger";
import { delayForStop, loadTripUpdates, loadVehiclePositions, realtimeFeeds, type RtTripUpdate } from "@/lib/realtime/gtfs-rt";
import { getTucsArrivals, TUCS_LIVE_ENABLED, TUCS_LIVE_SOURCE } from "@/lib/realtime/tucs-live";
import { mergeTucsArrivals } from "@/lib/realtime/tucs-merge";
import { toMadridParts } from "@/lib/time";
import { RouteSchema, type Departure, type LiveVehicle, type TransportKind, type TransportRoute, type TransportStop } from "@/lib/schemas";
import { getSupabaseAdmin } from "@/lib/supabase/admin";
import { secondsToHHMM } from "@/lib/time";
import { getMemoryStore } from "./memory-store";
import { isDbMode } from "./sync";
import { parseRows } from "./util";

/**
 * Tiempo real (GTFS-RT) cruzado con los horarios estáticos: solo se muestran vehículos cuyo viaje
 * existe en nuestros feeds (así el GTFS-RT nacional de Renfe queda reducido a la C6 y su entorno).
 */
interface TripInfo { trip_id: string; route_id: string; headsign: string | null }

async function tripsByIds(feedId: string, tripIds: string[]): Promise<Map<string, TripInfo>> {
  const out = new Map<string, TripInfo>();
  if (!tripIds.length) return out;
  if (isDbMode()) {
    const db = getSupabaseAdmin()!;
    for (let i = 0; i < tripIds.length; i += 200) {
      const { data, error } = await db.from("transport_trips").select("trip_id, route_id, headsign").eq("feed_id", feedId).in("trip_id", tripIds.slice(i, i + 200));
      if (error) throw new Error(error.message);
      for (const t of (data ?? []) as TripInfo[]) out.set(t.trip_id, t);
    }
    return out;
  }
  const feed = getMemoryStore().feeds.get(feedId);
  if (!feed) return out;
  const wanted = new Set(tripIds);
  for (const t of feed.trips) if (wanted.has(t.trip_id)) out.set(t.trip_id, { trip_id: t.trip_id, route_id: `${feedId}:${t.route_id}`, headsign: t.trip_headsign ?? null });
  return out;
}

async function routesByIds(ids: string[]): Promise<Map<string, TransportRoute>> {
  const uniq = [...new Set(ids)];
  if (!uniq.length) return new Map();
  if (isDbMode()) {
    const { data, error } = await getSupabaseAdmin()!.from("transport_routes").select("*").in("id", uniq);
    if (error) throw new Error(error.message);
    return new Map(parseRows(RouteSchema, data, "routes").map((r) => [r.id, r]));
  }
  const store = getMemoryStore();
  return new Map(uniq.map((id) => [id, store.routes.get(id)]).filter((x): x is [string, TransportRoute] => Boolean(x[1])));
}

async function stopNames(feedId: string, stopIds: string[]): Promise<Map<string, string>> {
  const uniq = [...new Set(stopIds)];
  if (!uniq.length) return new Map();
  if (isDbMode()) {
    const { data } = await getSupabaseAdmin()!.from("transport_stops").select("stop_id, name").eq("feed_id", feedId).in("stop_id", uniq);
    return new Map(((data ?? []) as Array<{ stop_id: string; name: string }>).map((s) => [s.stop_id, s.name]));
  }
  const store = getMemoryStore();
  return new Map(uniq.map((id) => [id, store.stops.get(`${feedId}:${id}`)?.name]).filter((x): x is [string, string] => Boolean(x[1])));
}

export interface LiveSnapshot {
  vehicles: LiveVehicle[];
  feeds: Array<{ feed_id: string; kind: TransportKind; attribution: string; vehicles: number; feed_timestamp: string | null; fetched_at: string; error: string | null }>;
  updated_at: string;
}

/** Vehículos en circulación ahora, de los feeds con tiempo real configurado, limitados a nuestros viajes. */
export async function getLiveVehicles(kind?: TransportKind): Promise<LiveSnapshot> {
  const vehicles: LiveVehicle[] = [];
  const feeds: LiveSnapshot["feeds"] = [];
  for (const feed of realtimeFeeds().filter((f) => !kind || f.kind === kind)) {
    try {
      const [vp, tu] = await Promise.all([loadVehiclePositions(feed), loadTripUpdates(feed)]);
      if (!vp) {
        feeds.push({ feed_id: feed.feed_id, kind: feed.kind, attribution: feed.attribution, vehicles: 0, feed_timestamp: null, fetched_at: new Date().toISOString(), error: null });
        continue;
      }
      const withTrip = vp.items.filter((v) => v.trip_id);
      const trips = await tripsByIds(feed.feed_id, withTrip.map((v) => v.trip_id!));
      const mine = withTrip.filter((v) => trips.has(v.trip_id!));
      const routes = await routesByIds(mine.map((v) => trips.get(v.trip_id!)!.route_id));
      const names = await stopNames(feed.feed_id, mine.map((v) => v.stop_id).filter((s): s is string => Boolean(s)));
      const updates = new Map<string, RtTripUpdate>((tu?.items ?? []).map((u) => [u.trip_id, u]));
      for (const v of mine) {
        const trip = trips.get(v.trip_id!)!;
        const route = routes.get(trip.route_id) ?? null;
        const upd = updates.get(v.trip_id!);
        vehicles.push({
          id: `${feed.feed_id}:${v.vehicle_id}`,
          feed_id: feed.feed_id,
          kind: route?.kind ?? feed.kind,
          route_id: route?.id ?? trip.route_id,
          route_short_name: route?.short_name ?? null,
          route_long_name: route?.long_name ?? null,
          route_color: route?.color ?? null,
          headsign: trip.headsign,
          trip_id: v.trip_id,
          label: v.label,
          latitude: v.latitude,
          longitude: v.longitude,
          bearing: v.bearing,
          speed_kmh: v.speed_kmh,
          status: v.status,
          stop_id: v.stop_id,
          stop_name: v.stop_id ? names.get(v.stop_id) ?? null : null,
          delay_seconds: upd ? delayForStop(upd, v.stop_id ?? "").delay : null,
          timestamp: v.timestamp,
        });
      }
      feeds.push({ feed_id: feed.feed_id, kind: feed.kind, attribution: feed.attribution, vehicles: mine.length, feed_timestamp: vp.feed_timestamp, fetched_at: vp.fetched_at, error: null });
    } catch (err) {
      logger.warn("realtime.feed_failed", { feed: feed.feed_id, error: err instanceof Error ? err.message : String(err) });
      feeds.push({ feed_id: feed.feed_id, kind: feed.kind, attribution: feed.attribution, vehicles: 0, feed_timestamp: null, fetched_at: new Date().toISOString(), error: "no disponible" });
    }
  }
  return { vehicles, feeds, updated_at: new Date().toISOString() };
}

/** Aplica retrasos/cancelaciones de GTFS-RT a las salidas programadas de una parada. Sin feed RT devuelve las salidas tal cual. */
export async function applyRealtime(departures: Departure[], stop: Pick<TransportStop, "feed_id" | "stop_id"> & { name?: string; id?: string }): Promise<{ items: Departure[]; realtime: boolean; attribution: string | null }> {
  // Bus urbano: llegadas en directo de tucs.es cruzadas con el horario oficial
  if (stop.feed_id === "urban" && TUCS_LIVE_ENABLED) return applyTucsLive(departures, stop);
  const feed = realtimeFeeds().find((f) => f.feed_id === stop.feed_id && f.trip_updates_url);
  if (!feed || !departures.length) return { items: departures, realtime: false, attribution: null };
  try {
    const tu = await loadTripUpdates(feed);
    if (!tu) return { items: departures, realtime: false, attribution: null };
    const updates = new Map(tu.items.map((u) => [u.trip_id, u]));
    let any = false;
    const items = departures.map((d) => {
      const upd = updates.get(d.trip_id);
      if (!upd) return d;
      any = true;
      const { delay, cancelled, skipped } = delayForStop(upd, stop.stop_id);
      if (cancelled || skipped) return { ...d, realtime: true, cancelled: true, delay_seconds: null, expected_time: null, expected_seconds: null };
      if (delay === null) return { ...d, realtime: true };
      const expected = d.seconds + delay;
      return { ...d, realtime: true, delay_seconds: delay, expected_seconds: expected, expected_time: secondsToHHMM(expected) };
    });
    return { items, realtime: any, attribution: feed.attribution };
  } catch (err) {
    logger.warn("realtime.trip_updates_failed", { feed: feed.feed_id, error: err instanceof Error ? err.message : String(err) });
    return { items: departures, realtime: false, attribution: null };
  }
}

async function applyTucsLive(departures: Departure[], stop: Pick<TransportStop, "feed_id" | "stop_id"> & { name?: string; id?: string }): Promise<{ items: Departure[]; realtime: boolean; attribution: string | null }> {
  try {
    const live = await getTucsArrivals(stop.stop_id, stop.name ?? "");
    if (!live.available || !live.arrivals.length) return { items: departures, realtime: false, attribution: null };
    const parts = toMadridParts();
    const nowSec = parts.hour * 3600 + parts.minute * 60 + parts.second;
    const routes = await routesForFeed("urban");
    const { items } = mergeTucsArrivals(departures, live.arrivals, nowSec, routes, stop.id ?? `urban:${stop.stop_id}`, parts.isoDate);
    return { items, realtime: true, attribution: TUCS_LIVE_SOURCE };
  } catch (err) {
    logger.warn("realtime.tucs_live_failed", { stop: stop.stop_id, error: err instanceof Error ? err.message : String(err) });
    return { items: departures, realtime: false, attribution: null };
  }
}

async function routesForFeed(feedId: string): Promise<Array<{ id: string; short_name: string; long_name: string; kind: TransportKind }>> {
  if (isDbMode()) {
    const { data } = await getSupabaseAdmin()!.from("transport_routes").select("*").eq("feed_id", feedId).limit(500);
    return parseRows(RouteSchema, data, "routes");
  }
  return [...getMemoryStore().routes.values()].filter((r) => r.feed_id === feedId);
}

