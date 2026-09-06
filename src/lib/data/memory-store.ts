import type {
  Address,
  Event,
  News,
  Place,
  Promotion,
  PromotionRedemption,
  RentalLead,
  RentalListing,
  RentalReport,
  SourceError,
  SourceSyncRun,
  Street,
  TransportAgency,
  TransportAlert,
  TransportRoute,
  TransportStop,
  WeatherSnapshot,
} from "@/lib/schemas";
import type { ParsedGtfsFeed } from "@/lib/sources/gtfs/parse";

/**
 * Almacén en memoria usado cuando Supabase no está configurado (desarrollo local
 * sin credenciales) y en tests. Vive en globalThis para sobrevivir al HMR.
 * Los datos manuales (alquileres/promociones enviados) se pierden al reiniciar.
 */
export interface MemoryStore {
  events: Map<string, Event>;
  news: Map<string, News>;
  places: Map<string, Place>;
  agencies: Map<string, TransportAgency>;
  routes: Map<string, TransportRoute>;
  stops: Map<string, TransportStop>;
  feeds: Map<string, ParsedGtfsFeed>;
  streets: Map<string, Street>;
  addresses: Map<string, Address>;
  alerts: Map<string, TransportAlert>;
  weather: WeatherSnapshot | null;
  rentals: Map<string, RentalListing>;
  promotions: Map<string, Promotion>;
  redemptions: Map<string, PromotionRedemption>;
  leads: RentalLead[];
  reports: RentalReport[];
  runs: SourceSyncRun[];
  errors: SourceError[];
  /** Última sincronización correcta por fuente (ms epoch) */
  syncedAt: Map<string, number>;
  /** Último fallo por fuente (ms epoch) para aplicar backoff en reintentos */
  lastFailureAt: Map<string, number>;
  /** Promesas de sincronización en curso para evitar ejecuciones concurrentes */
  inflight: Map<string, Promise<unknown>>;
  seeded: boolean;
}

declare global {
  var __castellonMemoryStore: MemoryStore | undefined;
}

export function createMemoryStore(): MemoryStore {
  return {
    events: new Map(),
    news: new Map(),
    places: new Map(),
    agencies: new Map(),
    routes: new Map(),
    stops: new Map(),
    feeds: new Map(),
    streets: new Map(),
    addresses: new Map(),
    alerts: new Map(),
    weather: null,
    rentals: new Map(),
    promotions: new Map(),
    redemptions: new Map(),
    leads: [],
    reports: [],
    runs: [],
    errors: [],
    syncedAt: new Map(),
    lastFailureAt: new Map(),
    inflight: new Map(),
    seeded: false,
  };
}

export function getMemoryStore(): MemoryStore {
  if (!globalThis.__castellonMemoryStore) globalThis.__castellonMemoryStore = createMemoryStore();
  return globalThis.__castellonMemoryStore;
}

export function resetMemoryStore(): void {
  globalThis.__castellonMemoryStore = createMemoryStore();
}
