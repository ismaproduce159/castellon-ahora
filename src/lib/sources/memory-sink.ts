import { getMemoryStore, type MemoryStore } from "@/lib/data/memory-store";
import type { Event, News, Place, SourceError, SourceSyncRun, TransportAlert, WeatherSnapshot, Address, Street } from "@/lib/schemas";
import { stableHash } from "@/lib/text";
import type { ParsedGtfsFeed } from "./gtfs/parse";
import { feedToDomain } from "./gtfs/query";
import type { Sink, UpsertResult } from "./types";

function upsertMap<T extends { id: string }>(map: Map<string, T>, items: T[], hashOf: (t: T) => string): UpsertResult {
  const r: UpsertResult = { created: 0, updated: 0, unchanged: 0 };
  for (const item of items) {
    const prev = map.get(item.id);
    if (!prev) r.created++;
    else if (hashOf(prev) !== hashOf(item)) r.updated++;
    else {
      r.unchanged++;
      continue;
    }
    map.set(item.id, item);
  }
  return r;
}

const hashIgnoringScrape = (x: { source_hash?: string | null; scraped_at?: string | null }) =>
  x.source_hash ?? stableHash({ ...x, scraped_at: null });

/** Sink en memoria: desarrollo sin Supabase y tests. */
export class MemorySink implements Sink {
  readonly name = "memory" as const;
  constructor(private readonly store: MemoryStore = getMemoryStore()) {}

  async upsertEvents(items: Event[]): Promise<UpsertResult> {
    return upsertMap(this.store.events, items, hashIgnoringScrape);
  }
  async upsertNews(items: News[]): Promise<UpsertResult> {
    return upsertMap(this.store.news, items, hashIgnoringScrape);
  }
  async upsertAddresses(streets: Street[], addresses: Address[]): Promise<UpsertResult> {
    this.store.streets = new Map(streets.map((x) => [x.id, x]));
    this.store.addresses = new Map(addresses.map((x) => [x.id, x]));
    return { created: streets.length + addresses.length, updated: 0, unchanged: 0 };
  }
  async mirrorImage(url: string): Promise<string | null> {
    return url; // sin almacenamiento en memoria: se usa la URL de la fuente
  }
  async upsertPlaces(items: Place[]): Promise<UpsertResult> {
    return upsertMap(this.store.places, items, hashIgnoringScrape);
  }
  async upsertTransportFeed(feed: ParsedGtfsFeed): Promise<UpsertResult> {
    const { agencies, routes, stops } = feedToDomain(feed);
    for (const [k, v] of this.store.routes) if (v.feed_id === feed.feed_id) this.store.routes.delete(k);
    for (const [k, v] of this.store.stops) if (v.feed_id === feed.feed_id) this.store.stops.delete(k);
    for (const [k, v] of this.store.agencies) if (v.feed_id === feed.feed_id) this.store.agencies.delete(k);
    const r1 = upsertMap(this.store.agencies, agencies, (a) => stableHash(a));
    const r2 = upsertMap(this.store.routes, routes, (a) => stableHash(a));
    const r3 = upsertMap(this.store.stops, stops, (a) => stableHash(a));
    this.store.feeds.set(feed.feed_id, feed);
    return { created: r1.created + r2.created + r3.created, updated: r1.updated + r2.updated + r3.updated, unchanged: r1.unchanged + r2.unchanged + r3.unchanged };
  }
  async upsertTransportAlerts(items: TransportAlert[], sourceId: string): Promise<UpsertResult> {
    // Los avisos desaparecidos de la fuente se eliminan (son efímeros por naturaleza)
    const ids = new Set(items.map((i) => i.id));
    for (const [k, v] of this.store.alerts) if (v.source_id === sourceId && !ids.has(k)) this.store.alerts.delete(k);
    return upsertMap(this.store.alerts, items, (a) => stableHash({ ...a, scraped_at: null }));
  }
  async saveWeather(snapshot: WeatherSnapshot): Promise<UpsertResult> {
    const prev = this.store.weather;
    this.store.weather = snapshot;
    return prev ? { created: 0, updated: 1, unchanged: 0 } : { created: 1, updated: 0, unchanged: 0 };
  }
  async recordRun(run: SourceSyncRun): Promise<void> {
    const idx = this.store.runs.findIndex((r) => r.id === run.id);
    if (idx >= 0) this.store.runs[idx] = run;
    else this.store.runs.unshift(run);
    if (this.store.runs.length > 200) this.store.runs.length = 200;
    if (run.status === "FAILED") this.store.lastFailureAt.set(run.source_id, Date.now());
    else if (run.status !== "RUNNING") this.store.syncedAt.set(run.source_id, Date.now());
  }
  async recordError(err: SourceError): Promise<void> {
    this.store.errors.unshift(err);
    if (this.store.errors.length > 300) this.store.errors.length = 300;
  }
}
