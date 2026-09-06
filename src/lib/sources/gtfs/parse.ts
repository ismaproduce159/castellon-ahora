import { unzipSync } from "fflate";
import type { TransportKind } from "@/lib/schemas";

/**
 * Parser GTFS estático (zip → estructuras en memoria).
 * Soporta agency, routes, trips, stops, stop_times, calendar, calendar_dates, shapes, fare_attributes.
 * No asume URL permanente: la URL la aporta el adaptador desde variables de entorno.
 */
export interface GtfsAgency { agency_id: string; agency_name: string; agency_url: string; agency_timezone: string }
export interface GtfsRoute { route_id: string; agency_id: string; route_short_name: string; route_long_name: string; route_type: number; route_color?: string; route_text_color?: string }
export interface GtfsTrip { route_id: string; service_id: string; trip_id: string; trip_headsign?: string; direction_id?: string; shape_id?: string }
export interface GtfsStop { stop_id: string; stop_name: string; stop_lat: number; stop_lon: number }
export interface GtfsStopTime { trip_id: string; arrival_time: string; departure_time: string; stop_id: string; stop_sequence: number }
export interface GtfsCalendar { service_id: string; monday: number; tuesday: number; wednesday: number; thursday: number; friday: number; saturday: number; sunday: number; start_date: string; end_date: string }
export interface GtfsCalendarDate { service_id: string; date: string; exception_type: number }
export interface GtfsShapePoint { shape_id: string; shape_pt_lat: number; shape_pt_lon: number; shape_pt_sequence: number }
export interface GtfsFare { fare_id: string; price: number; currency_type: string }

export interface ParsedGtfsFeed {
  feed_id: string;
  kind_resolver: (agencyId: string, route: GtfsRoute) => TransportKind;
  agencies: GtfsAgency[];
  routes: GtfsRoute[];
  trips: GtfsTrip[];
  stops: GtfsStop[];
  stop_times: GtfsStopTime[];
  calendar: GtfsCalendar[];
  calendar_dates: GtfsCalendarDate[];
  shapes: Map<string, Array<[number, number]>>;
  fares: GtfsFare[];
  source_url: string;
  fetched_at: string;
}

/**
 * Parser CSV RFC4180 mínimo (comillas, comas escapadas, CRLF) incremental: acepta texto por
 * trozos y convierte cada fila en objeto al cerrarse, descartándola al instante si `keep` la
 * rechaza. Así stop_times.txt de Renfe (1,9 M filas) se procesa sin materializar el fichero.
 */
class CsvStream {
  private header: string[] | null = null;
  private row: string[] = [];
  private field = "";
  private inQuotes = false;
  private first = true;
  readonly out: Record<string, string>[] = [];
  constructor(private readonly keep?: (row: Record<string, string>) => boolean) {}

  private endRow() {
    this.row.push(this.field);
    this.field = "";
    if (this.row.some((f) => f !== "")) {
      if (!this.header) this.header = this.row.map((h) => h.trim());
      else {
        const obj: Record<string, string> = {};
        for (let j = 0; j < this.header.length; j++) obj[this.header[j]] = (this.row[j] ?? "").trim();
        if (!this.keep || this.keep(obj)) this.out.push(obj);
      }
    }
    this.row = [];
  }

  push(chunk: string) {
    let src = chunk;
    if (this.first) {
      this.first = false;
      if (src.charCodeAt(0) === 0xfeff) src = src.slice(1);
    }
    for (let i = 0; i < src.length; i++) {
      const c = src[i];
      if (this.inQuotes) {
        if (c === '"') {
          if (src[i + 1] === '"') {
            this.field += '"';
            i++;
          } else this.inQuotes = false;
        } else this.field += c;
      } else if (c === '"') this.inQuotes = true;
      else if (c === ",") {
        this.row.push(this.field);
        this.field = "";
      } else if (c === "\n" || c === "\r") {
        if (c === "\r" && src[i + 1] === "\n") i++;
        this.endRow(); // un "\r" al final del trozo y "\n" al inicio del siguiente no crean fila: las vacías se ignoran
      } else this.field += c;
    }
  }
  end() {
    if (this.field !== "" || this.row.length) this.endRow();
    return this.out;
  }
}

export function parseCsv(text: string, keep?: (row: Record<string, string>) => boolean): Record<string, string>[] {
  const p = new CsvStream(keep);
  p.push(text);
  return p.end();
}

const CHUNK = 4 * 1024 * 1024;

/** Decodifica y parsea bytes UTF-8 por trozos de 4 MB. */
export function parseCsvBytes(bytes: Uint8Array, keep?: (row: Record<string, string>) => boolean): Record<string, string>[] {
  const decoder = new TextDecoder("utf-8");
  const p = new CsvStream(keep);
  for (let i = 0; i < bytes.length; i += CHUNK) p.push(decoder.decode(bytes.subarray(i, Math.min(i + CHUNK, bytes.length)), { stream: true }));
  p.push(decoder.decode());
  return p.end();
}

export interface ParseGtfsOptions {
  feedId: string;
  sourceUrl: string;
  kindResolver: ParsedGtfsFeed["kind_resolver"];
  /** Si se indica, solo se conservan estas agencias (y sus rutas/viajes/paradas). */
  agencyFilter?: (agency: GtfsAgency) => boolean;
  /** Filtro adicional por ruta (p. ej. municipios relevantes). */
  routeFilter?: (route: GtfsRoute, agency: GtfsAgency | undefined) => boolean;
  includeShapes?: boolean;
  fetchedAt?: Date;
}

export function parseGtfsZip(zip: Uint8Array, opts: ParseGtfsOptions): ParsedGtfsFeed {
  // Solo se descomprimen los ficheros necesarios (shapes.txt puede pesar cientos de MB)
  const wanted = new Set(["agency.txt", "routes.txt", "trips.txt", "stop_times.txt", "stops.txt", "calendar.txt", "calendar_dates.txt", "fare_attributes.txt", ...(opts.includeShapes ? ["shapes.txt"] : [])]);
  const files = unzipSync(zip, { filter: (f) => wanted.has(f.name.split("/").pop() ?? f.name) });
  const read = (name: string, keep?: (row: Record<string, string>) => boolean) => {
    const key = Object.keys(files).find((k) => k === name || k.endsWith(`/${name}`));
    if (!key) return [];
    const rows = parseCsvBytes(files[key], keep);
    delete files[key]; // el zip descomprimido no se necesita más
    return rows;
  };

  let agencies: GtfsAgency[] = read("agency.txt").map((r) => ({
    agency_id: r.agency_id || "default",
    agency_name: r.agency_name,
    agency_url: r.agency_url,
    agency_timezone: r.agency_timezone || "Europe/Madrid",
  }));
  if (opts.agencyFilter) agencies = agencies.filter(opts.agencyFilter);
  const agencyIds = new Set(agencies.map((a) => a.agency_id));
  const agencyById = new Map(agencies.map((a) => [a.agency_id, a]));

  let routes: GtfsRoute[] = read("routes.txt")
    .map((r) => ({
      route_id: r.route_id,
      agency_id: r.agency_id || agencies[0]?.agency_id || "default",
      route_short_name: r.route_short_name,
      route_long_name: r.route_long_name,
      route_type: Number(r.route_type ?? 3),
      route_color: r.route_color || undefined,
      route_text_color: r.route_text_color || undefined,
    }))
    .filter((r) => agencyIds.size === 0 || agencyIds.has(r.agency_id));
  if (opts.routeFilter) routes = routes.filter((r) => opts.routeFilter!(r, agencyById.get(r.agency_id)));
  const routeIds = new Set(routes.map((r) => r.route_id));

  const trips: GtfsTrip[] = read("trips.txt", (t) => routeIds.has(t.route_id))
    .map((t) => ({ route_id: t.route_id, service_id: t.service_id, trip_id: t.trip_id, trip_headsign: t.trip_headsign || undefined, direction_id: t.direction_id || undefined, shape_id: t.shape_id || undefined }));
  const tripIds = new Set(trips.map((t) => t.trip_id));
  const serviceIds = new Set(trips.map((t) => t.service_id));

  const stop_times: GtfsStopTime[] = read("stop_times.txt", (s) => tripIds.has(s.trip_id))
    .map((s) => ({ trip_id: s.trip_id, arrival_time: s.arrival_time, departure_time: s.departure_time || s.arrival_time, stop_id: s.stop_id, stop_sequence: Number(s.stop_sequence) }));
  const usedStops = new Set(stop_times.map((s) => s.stop_id));

  const stops: GtfsStop[] = read("stops.txt", (s) => usedStops.has(s.stop_id))
    .map((s) => ({ stop_id: s.stop_id, stop_name: s.stop_name, stop_lat: Number(s.stop_lat), stop_lon: Number(s.stop_lon) }))
    .filter((s) => Number.isFinite(s.stop_lat) && Number.isFinite(s.stop_lon));

  const calendar: GtfsCalendar[] = read("calendar.txt", (c) => serviceIds.has(c.service_id))
    .map((c) => ({ service_id: c.service_id, monday: +c.monday, tuesday: +c.tuesday, wednesday: +c.wednesday, thursday: +c.thursday, friday: +c.friday, saturday: +c.saturday, sunday: +c.sunday, start_date: c.start_date, end_date: c.end_date }));
  const calendar_dates: GtfsCalendarDate[] = read("calendar_dates.txt", (c) => serviceIds.has(c.service_id))
    .map((c) => ({ service_id: c.service_id, date: c.date, exception_type: Number(c.exception_type) }));

  const shapes = new Map<string, Array<[number, number]>>();
  if (opts.includeShapes) {
    const shapeIds = new Set(trips.map((t) => t.shape_id).filter(Boolean) as string[]);
    const pts = read("shapes.txt").filter((p) => shapeIds.has(p.shape_id));
    const grouped = new Map<string, GtfsShapePoint[]>();
    for (const p of pts) {
      const arr = grouped.get(p.shape_id) ?? [];
      arr.push({ shape_id: p.shape_id, shape_pt_lat: +p.shape_pt_lat, shape_pt_lon: +p.shape_pt_lon, shape_pt_sequence: +p.shape_pt_sequence });
      grouped.set(p.shape_id, arr);
    }
    for (const [id, arr] of grouped) shapes.set(id, arr.sort((a, b) => a.shape_pt_sequence - b.shape_pt_sequence).map((p) => [p.shape_pt_lon, p.shape_pt_lat]));
  }

  const fares: GtfsFare[] = read("fare_attributes.txt").map((f) => ({ fare_id: f.fare_id, price: Number(f.price), currency_type: f.currency_type }));

  return {
    feed_id: opts.feedId,
    kind_resolver: opts.kindResolver,
    agencies,
    routes,
    trips,
    stops,
    stop_times,
    calendar,
    calendar_dates,
    shapes,
    fares,
    source_url: opts.sourceUrl,
    fetched_at: (opts.fetchedAt ?? new Date()).toISOString(),
  };
}

/** Municipio entre corchetes al final del nombre de parada: "Passeig Universitat 8 [Castelló de la Plana]" */
export function municipalityFromStopName(name: string): string | null {
  const m = name.match(/\[([^\]]+)\]\s*$/);
  return m ? m[1].trim() : null;
}
