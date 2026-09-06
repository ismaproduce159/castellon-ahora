import { fetchJson } from "@/lib/http";
import type { TransportKind } from "@/lib/schemas";

/**
 * GTFS-Realtime (JSON) genérico: posiciones de vehículos y actualizaciones de viaje.
 * Cada feed estático (renfe, gva, urban) puede tener sus URL de tiempo real por variable de entorno;
 * solo Renfe las publica hoy en abierto. Cuando TUCS o la GVA publiquen las suyas, basta configurar la URL.
 */
export interface RtFeedConfig {
  feed_id: string;
  kind: TransportKind;
  vehicles_url: string | null;
  trip_updates_url: string | null;
  attribution: string;
}

export function realtimeFeeds(): RtFeedConfig[] {
  const env = (k: string) => process.env[k]?.trim() || null;
  const feeds: RtFeedConfig[] = [
    {
      feed_id: "renfe",
      kind: "CERCANIAS",
      vehicles_url: env("RENFE_GTFS_RT_VEHICLES_URL") ?? "https://gtfsrt.renfe.com/vehicle_positions.json",
      trip_updates_url: env("RENFE_GTFS_RT_TRIP_UPDATES_URL") ?? "https://gtfsrt.renfe.com/trip_updates.json",
      attribution: "Renfe (GTFS-RT, datos abiertos)",
    },
    { feed_id: "urban", kind: "URBANO", vehicles_url: env("URBAN_GTFS_RT_VEHICLES_URL"), trip_updates_url: env("URBAN_GTFS_RT_TRIP_UPDATES_URL"), attribution: "TUCS (GTFS-RT)" },
    { feed_id: "gva", kind: "TRAM", vehicles_url: env("GVA_GTFS_RT_VEHICLES_URL"), trip_updates_url: env("GVA_GTFS_RT_TRIP_UPDATES_URL"), attribution: "Generalitat Valenciana (GTFS-RT)" },
  ];
  return feeds.filter((f) => f.vehicles_url || f.trip_updates_url);
}

export interface RtVehicle {
  feed_id: string;
  vehicle_id: string;
  label: string | null;
  trip_id: string | null;
  route_id: string | null;
  latitude: number;
  longitude: number;
  bearing: number | null;
  speed_kmh: number | null;
  status: "INCOMING_AT" | "STOPPED_AT" | "IN_TRANSIT_TO" | null;
  stop_id: string | null;
  timestamp: string | null; // ISO
}

export interface RtStopUpdate {
  stop_id: string | null;
  stop_sequence: number | null;
  arrival_delay: number | null;
  departure_delay: number | null;
  arrival_time: string | null;
  departure_time: string | null;
  skipped: boolean;
}

export interface RtTripUpdate {
  trip_id: string;
  route_id: string | null;
  delay: number | null;
  cancelled: boolean;
  stops: RtStopUpdate[];
  timestamp: string | null;
}

export interface RtSnapshot<T> {
  feed_id: string;
  fetched_at: string;
  feed_timestamp: string | null;
  items: T[];
}

// El JSON de GTFS-RT llega en camelCase (protobuf → JSON) o snake_case según el operador
type Any = Record<string, unknown>;
const get = (o: Any | undefined, ...keys: string[]): unknown => {
  if (!o) return undefined;
  for (const k of keys) if (o[k] !== undefined && o[k] !== null) return o[k];
  return undefined;
};
const num = (v: unknown): number | null => (typeof v === "number" && Number.isFinite(v) ? v : typeof v === "string" && v.trim() !== "" && Number.isFinite(Number(v)) ? Number(v) : null);
const str = (v: unknown): string | null => (typeof v === "string" && v !== "" ? v : typeof v === "number" ? String(v) : null);
const epochToIso = (v: unknown): string | null => {
  const n = num(v);
  return n ? new Date(n * 1000).toISOString() : null;
};

export function parseVehiclePositions(feed: Any, feedId: string, fetchedAt = new Date()): RtSnapshot<RtVehicle> {
  const entities = (get(feed, "entity", "entities") as Any[] | undefined) ?? [];
  const items: RtVehicle[] = [];
  for (const e of entities) {
    const v = get(e, "vehicle", "vehiclePosition", "vehicle_position") as Any | undefined;
    if (!v) continue;
    const pos = get(v, "position") as Any | undefined;
    const lat = num(get(pos, "latitude", "lat"));
    const lon = num(get(pos, "longitude", "lon", "lng"));
    if (lat === null || lon === null) continue;
    const trip = get(v, "trip") as Any | undefined;
    const desc = get(v, "vehicle", "vehicleDescriptor", "vehicle_descriptor") as Any | undefined;
    const statusRaw = str(get(v, "currentStatus", "current_status"));
    const speed = num(get(pos, "speed")); // m/s según la especificación
    items.push({
      feed_id: feedId,
      vehicle_id: str(get(desc, "id")) ?? str(get(e, "id")) ?? `${feedId}-${items.length}`,
      label: str(get(desc, "label")),
      trip_id: str(get(trip, "tripId", "trip_id")),
      route_id: str(get(trip, "routeId", "route_id")),
      latitude: lat,
      longitude: lon,
      bearing: num(get(pos, "bearing")),
      speed_kmh: speed === null ? null : Math.round(speed * 3.6),
      status: statusRaw === "INCOMING_AT" || statusRaw === "STOPPED_AT" || statusRaw === "IN_TRANSIT_TO" ? statusRaw : null,
      stop_id: str(get(v, "stopId", "stop_id")),
      timestamp: epochToIso(get(v, "timestamp")),
    });
  }
  return { feed_id: feedId, fetched_at: fetchedAt.toISOString(), feed_timestamp: epochToIso(get(get(feed, "header") as Any, "timestamp")), items };
}

export function parseTripUpdates(feed: Any, feedId: string, fetchedAt = new Date()): RtSnapshot<RtTripUpdate> {
  const entities = (get(feed, "entity", "entities") as Any[] | undefined) ?? [];
  const items: RtTripUpdate[] = [];
  for (const e of entities) {
    const tu = get(e, "tripUpdate", "trip_update") as Any | undefined;
    if (!tu) continue;
    const trip = get(tu, "trip") as Any | undefined;
    const tripId = str(get(trip, "tripId", "trip_id"));
    if (!tripId) continue;
    const rel = str(get(trip, "scheduleRelationship", "schedule_relationship"));
    const stops = ((get(tu, "stopTimeUpdate", "stop_time_update") as Any[] | undefined) ?? []).map((s) => {
      const arr = get(s, "arrival") as Any | undefined;
      const dep = get(s, "departure") as Any | undefined;
      const srel = str(get(s, "scheduleRelationship", "schedule_relationship"));
      return {
        stop_id: str(get(s, "stopId", "stop_id")),
        stop_sequence: num(get(s, "stopSequence", "stop_sequence")),
        arrival_delay: num(get(arr, "delay")),
        departure_delay: num(get(dep, "delay")),
        arrival_time: epochToIso(get(arr, "time")),
        departure_time: epochToIso(get(dep, "time")),
        skipped: srel === "SKIPPED",
      };
    });
    items.push({ trip_id: tripId, route_id: str(get(trip, "routeId", "route_id")), delay: num(get(tu, "delay")), cancelled: rel === "CANCELED" || rel === "CANCELLED", stops, timestamp: epochToIso(get(tu, "timestamp")) });
  }
  return { feed_id: feedId, fetched_at: fetchedAt.toISOString(), feed_timestamp: epochToIso(get(get(feed, "header") as Any, "timestamp")), items };
}

/** Caché en proceso de pocos segundos: los feeds RT se actualizan cada 15-60 s y no conviene martillearlos. */
const cache = new Map<string, { at: number; value: unknown }>();
const RT_TTL_MS = 20_000;

async function cached<T>(key: string, fn: () => Promise<T>): Promise<T> {
  const hit = cache.get(key);
  if (hit && Date.now() - hit.at < RT_TTL_MS) return hit.value as T;
  const value = await fn();
  cache.set(key, { at: Date.now(), value });
  return value;
}

export async function loadVehiclePositions(feed: RtFeedConfig): Promise<RtSnapshot<RtVehicle> | null> {
  if (!feed.vehicles_url) return null;
  return cached(`vp:${feed.feed_id}`, async () => parseVehiclePositions(await fetchJson<Any>(feed.vehicles_url!, { timeoutMs: 10000, minIntervalMs: 0, revalidate: 0 }), feed.feed_id));
}

export async function loadTripUpdates(feed: RtFeedConfig): Promise<RtSnapshot<RtTripUpdate> | null> {
  if (!feed.trip_updates_url) return null;
  return cached(`tu:${feed.feed_id}`, async () => parseTripUpdates(await fetchJson<Any>(feed.trip_updates_url!, { timeoutMs: 10000, minIntervalMs: 0, revalidate: 0 }), feed.feed_id));
}

/** Retraso aplicable a una salida concreta: el de su parada si existe, si no el global del viaje. */
export function delayForStop(update: RtTripUpdate | undefined, stopId: string, stopSequence?: number | null): { delay: number | null; skipped: boolean; cancelled: boolean } {
  if (!update) return { delay: null, skipped: false, cancelled: false };
  if (update.cancelled) return { delay: null, skipped: false, cancelled: true };
  const s = update.stops.find((x) => x.stop_id === stopId) ?? (stopSequence != null ? update.stops.find((x) => x.stop_sequence === stopSequence) : undefined);
  if (s) return { delay: s.departure_delay ?? s.arrival_delay ?? update.delay, skipped: s.skipped, cancelled: false };
  // Sin actualización para esta parada: se propaga el último retraso conocido del recorrido (o el global)
  const known = [...update.stops].reverse().find((x) => x.departure_delay !== null || x.arrival_delay !== null);
  return { delay: known?.departure_delay ?? known?.arrival_delay ?? update.delay, skipped: false, cancelled: false };
}
