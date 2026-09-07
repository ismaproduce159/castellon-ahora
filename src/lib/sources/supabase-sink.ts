import { logger } from "@/lib/logger";
import type { SupabaseClient } from "@supabase/supabase-js";
import type { Address, Event, News, Place, SourceError, SourceSyncRun, Street, TransportAlert, WeatherSnapshot } from "@/lib/schemas";
import { stableHash } from "@/lib/text";
import type { ParsedGtfsFeed } from "./gtfs/parse";
import { feedToDomain } from "./gtfs/query";
import type { Sink, UpsertResult } from "./types";
import { mirrorImageToStorage } from "@/lib/images/mirror";

const CHUNK = 500;

async function chunked<T>(rows: T[], fn: (chunk: T[]) => Promise<void>, size = CHUNK) {
  for (let i = 0; i < rows.length; i += size) await fn(rows.slice(i, i + size));
}

function fail(op: string, error: { message: string } | null) {
  if (error) throw new Error(`Supabase ${op}: ${error.message}`);
}

/**
 * Sink de Supabase (service role). Calcula creados/actualizados/sin cambios
 * comparando `source_hash` y hace upsert por lotes. Nunca borra contenido de una
 * fuente por un fallo: solo sustituye feeds GTFS completos cuando el nuevo es válido.
 */
export class SupabaseSink implements Sink {
  readonly name = "supabase" as const;
  constructor(private readonly db: SupabaseClient) {}
  mirrorImage(url: string, folder: string) {
    return mirrorImageToStorage(this.db, url, folder);
  }
  async upsertAddresses(streets: Street[], addresses: Address[]): Promise<UpsertResult> {
    // Sustitución completa: el Catastro publica el callejero entero cada vez
    fail("delete addresses", (await this.db.from("addresses").delete().neq("id", "")).error);
    fail("delete streets", (await this.db.from("streets").delete().neq("id", "")).error);
    await chunked(streets, async (c) => fail("insert streets", (await this.db.from("streets").insert(c)).error), 500);
    await chunked(addresses, async (c) => fail("insert addresses", (await this.db.from("addresses").insert(c)).error), 1000);
    return { created: streets.length + addresses.length, updated: 0, unchanged: 0 };
  }

  /**
   * `preserve`: columnas que la fuente no gestiona (p. ej. la foto libre asignada por el enriquecimiento
   * o la verificación de un negocio) y que deben conservarse cuando la fila se reescribe.
   */
  private async diffAndUpsert<T extends { id: string; source_hash?: string | null }>(table: string, items: T[], sourceId: string, hashOf: (t: T) => string, preserve: string[] = []): Promise<UpsertResult> {
    const { data: existing, error } = await this.db.from(table).select(["id", "source_hash", ...preserve].join(", ")).eq("source_id", sourceId);
    fail(`select ${table}`, error);
    const rows = (existing ?? []) as unknown as Array<Record<string, unknown> & { id: string; source_hash: string | null }>;
    const known = new Map(rows.map((r) => [r.id, r.source_hash]));
    const kept = new Map(rows.map((r) => [r.id, r]));
    const result: UpsertResult = { created: 0, updated: 0, unchanged: 0 };
    const toWrite: T[] = [];
    for (const item of items) {
      const h = hashOf(item);
      if (!known.has(item.id)) result.created++;
      else if (known.get(item.id) !== h) result.updated++;
      else {
        result.unchanged++;
        continue;
      }
      const prev = kept.get(item.id);
      const preserved = prev ? Object.fromEntries(preserve.filter((c) => prev[c] !== null && prev[c] !== undefined).map((c) => [c, prev[c]])) : {};
      toWrite.push({ ...item, ...preserved, source_hash: h });
    }
    await chunked(toWrite, async (chunk) => {
      const { error: e } = await this.db.from(table).upsert(chunk, { onConflict: "id" });
      fail(`upsert ${table}`, e);
    });
    return result;
  }

  upsertEvents(items: Event[], sourceId: string) {
    return this.diffAndUpsert("events", items, sourceId, (e) => e.source_hash ?? stableHash({ ...e, scraped_at: null, source_hash: null }));
  }
  upsertNews(items: News[], sourceId: string) {
    return this.diffAndUpsert("news", items, sourceId, (n) => n.source_hash ?? stableHash({ ...n, scraped_at: null, source_hash: null }));
  }
  upsertPlaces(items: Place[], sourceId: string) {
    return this.diffAndUpsert("places", items, sourceId, (p) => p.source_hash ?? stableHash({ ...p, scraped_at: null, source_hash: null }), ["image_url", "image_credit", "image_credit_url", "image_checked_at", "verified", "business_id", "featured", "sponsored"]);
  }

  async upsertTransportFeed(feed: ParsedGtfsFeed): Promise<UpsertResult> {
    const { agencies, routes, stops } = feedToDomain(feed);
    const feedId = feed.feed_id;
    // Huella del contenido: si el operador no ha cambiado el feed, no se reescribe nada (TUCS: ~1 M de horas de paso)
    const hash = stableHash({
      routes: feed.routes.map((r) => r.route_id).sort(),
      trips: feed.trips.length,
      stop_times: feed.stop_times.length,
      first: feed.stop_times[0] ?? null,
      last: feed.stop_times[feed.stop_times.length - 1] ?? null,
      calendar_dates: feed.calendar_dates.map((c) => `${c.service_id}:${c.date}:${c.exception_type}`).sort(),
      calendar: feed.calendar.map((c) => `${c.service_id}:${c.start_date}:${c.end_date}`).sort(),
    });
    const { data: prev } = await this.db.from("transport_feed_versions").select("hash").eq("feed_id", feedId).maybeSingle();
    if ((prev as { hash?: string } | null)?.hash === hash) {
      await this.db.from("transport_feed_versions").update({ updated_at: new Date().toISOString() }).eq("feed_id", feedId);
      return { created: 0, updated: 0, unchanged: agencies.length + routes.length + stops.length };
    }
    // Sustitución "suficiente": borrado del feed en una función SQL con statement_timeout propio
    // (el borrado de stop_times por la API REST agotaba el tiempo de espera) y reinserción.
    const { error: delErr } = await this.db.rpc("transport_delete_feed", { p_feed: feedId });
    if (delErr) {
      logger.warn("transport.delete_feed.rpc_failed", { feed: feedId, error: delErr.message });
      // Sin la función SQL (o si agota su tiempo): borrar horas de paso y viajes por lotes de viajes
      // (un solo DELETE de ~1 M de filas supera el statement_timeout de 8 s de la API REST) y el resto por tabla.
      const tripIds: string[] = [];
      for (let from = 0; ; from += 1000) {
        const { data, error } = await this.db.from("transport_trips").select("id").eq("feed_id", feedId).range(from, from + 999);
        fail("select trips", error);
        const rows = (data ?? []) as Array<{ id: string }>;
        tripIds.push(...rows.map((r) => r.id));
        if (rows.length < 1000) break;
      }
      for (let i = 0; i < tripIds.length; i += 300) {
        const { error } = await this.db.from("transport_stop_times").delete().in("trip_id", tripIds.slice(i, i + 300));
        fail("delete stop_times (lote)", error);
      }
      for (let i = 0; i < tripIds.length; i += 1000) {
        const { error } = await this.db.from("transport_trips").delete().in("id", tripIds.slice(i, i + 1000));
        fail("delete trips (lote)", error);
      }
      for (const table of ["transport_calendar_dates", "transport_calendar", "transport_stops", "transport_routes", "transport_agencies"]) {
        const { error } = await this.db.from(table).delete().eq("feed_id", feedId);
        fail(`delete ${table}`, error);
      }
    }
    await chunked(agencies, async (c) => fail("insert agencies", (await this.db.from("transport_agencies").insert(c)).error));
    await chunked(routes, async (c) => fail("insert routes", (await this.db.from("transport_routes").insert(c)).error));
    await chunked(stops, async (c) => fail("insert stops", (await this.db.from("transport_stops").insert(c)).error));
    const trips = feed.trips.map((t) => ({ id: `${feedId}:${t.trip_id}`, feed_id: feedId, trip_id: t.trip_id, route_id: `${feedId}:${t.route_id}`, service_id: t.service_id, headsign: t.trip_headsign ?? null, direction_id: t.direction_id ?? null, shape_id: t.shape_id ?? null }));
    await chunked(trips, async (c) => fail("insert trips", (await this.db.from("transport_trips").insert(c)).error), 1000);
    const stopTimes = feed.stop_times.map((s) => ({ feed_id: feedId, trip_id: `${feedId}:${s.trip_id}`, stop_id: `${feedId}:${s.stop_id}`, departure_time: s.departure_time, arrival_time: s.arrival_time, stop_sequence: s.stop_sequence }));
    await chunked(stopTimes, async (c) => fail("insert stop_times", (await this.db.from("transport_stop_times").insert(c)).error), 2000);
    const cal = feed.calendar.map((c) => ({ feed_id: feedId, service_id: c.service_id, monday: c.monday === 1, tuesday: c.tuesday === 1, wednesday: c.wednesday === 1, thursday: c.thursday === 1, friday: c.friday === 1, saturday: c.saturday === 1, sunday: c.sunday === 1, start_date: c.start_date, end_date: c.end_date }));
    await chunked(cal, async (c) => fail("insert calendar", (await this.db.from("transport_calendar").insert(c)).error));
    const calDates = feed.calendar_dates.map((c) => ({ feed_id: feedId, service_id: c.service_id, date: c.date, exception_type: c.exception_type }));
    await chunked(calDates, async (c) => fail("insert calendar_dates", (await this.db.from("transport_calendar_dates").insert(c)).error), 2000);
    const shapes = [...feed.shapes.entries()].map(([shape_id, coords]) => ({ id: `${feedId}:${shape_id}`, feed_id: feedId, shape_id, geometry: { type: "LineString", coordinates: coords } }));
    if (shapes.length) {
      await this.db.from("transport_shapes").delete().eq("feed_id", feedId);
      await chunked(shapes, async (c) => fail("insert shapes", (await this.db.from("transport_shapes").insert(c)).error), 100);
    }
    await this.db.from("transport_feed_versions").upsert({ feed_id: feedId, hash, routes: routes.length, stops: stops.length, trips: feed.trips.length, stop_times: feed.stop_times.length, updated_at: new Date().toISOString() }, { onConflict: "feed_id" });
    return { created: agencies.length + routes.length + stops.length, updated: 0, unchanged: 0 };
  }

  async upsertTransportAlerts(items: TransportAlert[], sourceId: string): Promise<UpsertResult> {
    const ids = items.map((i) => i.id);
    const { error: delErr } = ids.length
      ? await this.db.from("transport_alerts").delete().eq("source_id", sourceId).not("id", "in", `(${ids.map((i) => `"${i}"`).join(",")})`)
      : await this.db.from("transport_alerts").delete().eq("source_id", sourceId);
    fail("delete alerts", delErr);
    const rows = items.map((a) => ({ ...a, source_hash: stableHash({ ...a, scraped_at: null }) }));
    const { error } = await this.db.from("transport_alerts").upsert(rows, { onConflict: "id" });
    fail("upsert alerts", error);
    return { created: 0, updated: rows.length, unchanged: 0 };
  }

  async saveWeather(snapshot: WeatherSnapshot): Promise<UpsertResult> {
    const { error } = await this.db.from("weather_snapshots").insert({ ...snapshot, id: undefined });
    fail("insert weather", error);
    return { created: 1, updated: 0, unchanged: 0 };
  }

  async recordRun(run: SourceSyncRun): Promise<void> {
    const { error } = await this.db.from("source_sync_runs").upsert(run, { onConflict: "id" });
    fail("upsert run", error);
  }

  async recordError(err: SourceError): Promise<void> {
    const { error } = await this.db.from("source_errors").insert(err);
    fail("insert error", error);
  }
}
