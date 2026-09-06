import type { logger as Logger } from "@/lib/logger";
import type { Address, Event, News, Place, SourceDefinition, SourceError, SourceSyncRun, Street, TransportAlert, WeatherSnapshot } from "@/lib/schemas";
import type { ParsedGtfsFeed } from "@/lib/sources/gtfs/parse";

/** Resultado de persistir un lote de elementos. */
export interface UpsertResult {
  created: number;
  updated: number;
  unchanged: number;
}

/**
 * Destino de persistencia. Dos implementaciones:
 *  - SupabaseSink: base de datos real.
 *  - MemorySink: almacén en memoria para desarrollo sin Supabase / tests.
 */
export interface Sink {
  readonly name: "supabase" | "memory";
  upsertEvents(items: Event[], sourceId: string): Promise<UpsertResult>;
  upsertNews(items: News[], sourceId: string): Promise<UpsertResult>;
  upsertPlaces(items: Place[], sourceId: string): Promise<UpsertResult>;
  upsertTransportFeed(feed: ParsedGtfsFeed): Promise<UpsertResult>;
  upsertTransportAlerts(items: TransportAlert[], sourceId: string): Promise<UpsertResult>;
  saveWeather(snapshot: WeatherSnapshot): Promise<UpsertResult>;
  recordRun(run: SourceSyncRun): Promise<void>;
  recordError(err: SourceError): Promise<void>;
  /** Copia una imagen de la fuente en nuestro almacenamiento y devuelve su URL pública (null si falla; memoria: la URL original). */
  mirrorImage(url: string, folder: string): Promise<string | null>;
  /** Sustituye el callejero oficial (calles + direcciones) por el nuevo lote. */
  upsertAddresses(streets: Street[], addresses: Address[]): Promise<UpsertResult>;
}

export interface SyncContext {
  sink: Sink;
  now: Date;
  log: typeof Logger;
  runId: string;
  triggeredBy: string;
  /** Errores no fatales acumulados durante la ejecución */
  warnings: string[];
}

export interface ValidationOutcome<Item> {
  valid: Item[];
  invalid: Array<{ item: unknown; error: string }>;
}

/**
 * Contrato de todo adaptador de fuente. La UI nunca conoce el HTML/JSON externo:
 * solo consume los tipos de dominio que devuelve `normalize`.
 */
export interface SourceAdapter<Raw = unknown, Parsed = unknown, Item = unknown> {
  readonly definition: SourceDefinition;
  fetch(ctx: SyncContext): Promise<Raw>;
  parse(raw: Raw, ctx: SyncContext): Promise<Parsed[]> | Parsed[];
  normalize(parsed: Parsed[], ctx: SyncContext): Item[];
  validate(items: Item[], ctx: SyncContext): ValidationOutcome<Item>;
  save(items: Item[], ctx: SyncContext): Promise<UpsertResult>;
}

export interface SyncRunOutcome {
  run: SourceSyncRun;
  items: unknown[];
}

export class SourceUnavailableError extends Error {
  constructor(
    public readonly sourceId: string,
    message: string,
  ) {
    super(message);
    this.name = "SourceUnavailableError";
  }
}
