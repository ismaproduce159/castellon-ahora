import { readFileSync } from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";
import { parseCsv, parseGtfsZip } from "@/lib/sources/gtfs/parse";
import { feedToDomain, isServiceActive, nextDepartures, stopsNear } from "@/lib/sources/gtfs/query";
import { gvaKindResolver } from "@/lib/sources/gtfs-gva";

const zip = new Uint8Array(readFileSync(path.join(__dirname, "fixtures", "gtfs-tram-sample.zip")));
const feed = parseGtfsZip(zip, { feedId: "gva", sourceUrl: "fixture", kindResolver: gvaKindResolver });

describe("GTFS", () => {
  it("parsea CSV con comillas y saltos de línea", () => {
    const rows = parseCsv('a,b\n1,"x, y"\r\n2,"con ""comillas"""\n');
    expect(rows).toEqual([{ a: "1", b: "x, y" }, { a: "2", b: 'con "comillas"' }]);
  });
  it("carga el feed de muestra del TRAM (agencia 5999)", () => {
    expect(feed.agencies[0].agency_id).toBe("5999");
    expect(feed.routes.length).toBeGreaterThan(0);
    expect(feed.stops.length).toBeGreaterThan(0);
    expect(feed.stop_times.length).toBeGreaterThan(0);
    const { routes, stops } = feedToDomain(feed);
    expect(routes.every((r) => r.kind === "TRAM")).toBe(true);
    expect(stops.every((s) => s.id.startsWith("gva:"))).toBe(true);
    expect(stops.some((s) => s.municipality)).toBe(true);
  });
  it("evalúa servicios activos por calendar_dates", () => {
    const cd = feed.calendar_dates[0];
    const iso = `${cd.date.slice(0, 4)}-${cd.date.slice(4, 6)}-${cd.date.slice(6, 8)}`;
    expect(isServiceActive(feed, cd.service_id, iso)).toBe(cd.exception_type === 1);
    expect(isServiceActive(feed, "inexistente", iso)).toBe(false);
  });
  it("calcula próximas salidas ordenadas y dentro de la ventana", () => {
    const cd = feed.calendar_dates.find((c) => c.exception_type === 1)!;
    const trip = feed.trips.find((t) => t.service_id === cd.service_id)!;
    const st = feed.stop_times.find((s) => s.trip_id === trip.trip_id)!;
    const [h, m] = st.departure_time.split(":").map(Number);
    const iso = `${cd.date.slice(0, 4)}-${cd.date.slice(4, 6)}-${cd.date.slice(6, 8)}`;
    // 30 minutos antes de la salida (hora local Madrid)
    const now = new Date(`${iso}T${String(h).padStart(2, "0")}:${String(m).padStart(2, "0")}:00+02:00`);
    now.setMinutes(now.getMinutes() - 30);
    const deps = nextDepartures(feed, st.stop_id, { now, windowMinutes: 120 });
    expect(deps.length).toBeGreaterThan(0);
    expect(deps.some((d) => d.trip_id === trip.trip_id)).toBe(true);
    for (let i = 1; i < deps.length; i++) expect(deps[i].seconds).toBeGreaterThanOrEqual(deps[i - 1].seconds);
  });
  it("encuentra paradas cercanas", () => {
    const { stops } = feedToDomain(feed);
    const near = stopsNear(stops, stops[0], 300, 5);
    expect(near[0].id).toBe(stops[0].id);
    expect(near[0].distance_m).toBe(0);
  });
});

describe("GTFS — lectura en streaming del zip", () => {
  it("lista las entradas del zip sin descomprimir", async () => {
    const { listZipEntries } = await import("@/lib/sources/gtfs/parse");
    const names = listZipEntries(zip);
    expect(names.has("stop_times.txt")).toBe(true);
    expect(names.has("routes.txt")).toBe(true);
  });
  it("parsea una entrada filtrando por columna y devuelve null si no existe", async () => {
    const { parseZipCsvEntry } = await import("@/lib/sources/gtfs/parse");
    const all = parseZipCsvEntry(zip, "stop_times.txt")!;
    const tripId = all[0].trip_id;
    const some = parseZipCsvEntry(zip, "stop_times.txt", { column: "trip_id", values: new Set([tripId]) })!;
    expect(some.length).toBeGreaterThan(0);
    expect(some.length).toBeLessThan(all.length);
    expect(some.every((r) => r.trip_id === tripId)).toBe(true);
    expect(parseZipCsvEntry(zip, "stop_times.txt", { column: "trip_id", values: new Set() })).toEqual([]);
    expect(parseZipCsvEntry(zip, "no-existe.txt")).toBeNull();
    // Una columna desconocida no filtra (se conservan todas las filas)
    expect(parseZipCsvEntry(zip, "stop_times.txt", { column: "inexistente", values: new Set() })!.length).toBe(all.length);
  });
  it("el filtro por columna equivale al filtro por función", () => {
    const byFn = parseCsv("a,b\n1,x\n2,y\n3,x\n", (r) => r.b === "x");
    const byCol = parseCsv("a,b\n1,x\n2,y\n3,x\n", { column: "b", values: new Set(["x"]) });
    expect(byCol).toEqual(byFn);
    expect(byCol.map((r) => r.a)).toEqual(["1", "3"]);
  });
});

describe("GTFS-Realtime (JSON)", () => {
  it("normaliza posiciones de vehículos en camelCase y snake_case", async () => {
    const { parseVehiclePositions } = await import("@/lib/realtime/gtfs-rt");
    const camel = parseVehiclePositions({ header: { timestamp: "1788720033" }, entity: [{ id: "VP_1", vehicle: { trip: { tripId: "4047D24354C6" }, position: { latitude: 39.93, longitude: -0.09, bearing: 30, speed: 20 }, currentStatus: "IN_TRANSIT_TO", timestamp: "1788720028", stopId: "65200", vehicle: { id: "24354", label: "C6-24354" } } }] }, "renfe");
    expect(camel.items).toHaveLength(1);
    expect(camel.items[0]).toMatchObject({ trip_id: "4047D24354C6", stop_id: "65200", status: "IN_TRANSIT_TO", speed_kmh: 72, vehicle_id: "24354" });
    expect(camel.feed_timestamp).toBe(new Date(1788720033 * 1000).toISOString());
    const snake = parseVehiclePositions({ entity: [{ id: "v2", vehicle: { trip: { trip_id: "T1" }, position: { latitude: "39.98", longitude: "-0.03" }, current_status: "STOPPED_AT", stop_id: "S1" } }] }, "urban");
    expect(snake.items[0]).toMatchObject({ trip_id: "T1", stop_id: "S1", status: "STOPPED_AT", latitude: 39.98 });
    // sin posición → se descarta
    expect(parseVehiclePositions({ entity: [{ id: "x", vehicle: { trip: { tripId: "T" } } }] }, "renfe").items).toHaveLength(0);
  });
  it("aplica el retraso de la parada, el global o la cancelación", async () => {
    const { parseTripUpdates, delayForStop } = await import("@/lib/realtime/gtfs-rt");
    const tu = parseTripUpdates({ entity: [{ id: "TU1", tripUpdate: { trip: { tripId: "T1", scheduleRelationship: "SCHEDULED" }, delay: 60, stopTimeUpdate: [{ stopId: "A", arrival: { delay: 120 } }, { stopId: "B", scheduleRelationship: "SKIPPED" }] } }, { id: "TU2", tripUpdate: { trip: { tripId: "T2", scheduleRelationship: "CANCELED" } } }] }, "renfe");
    const byId = new Map(tu.items.map((u) => [u.trip_id, u]));
    expect(delayForStop(byId.get("T1"), "A")).toEqual({ delay: 120, skipped: false, cancelled: false });
    expect(delayForStop(byId.get("T1"), "B").skipped).toBe(true);
    expect(delayForStop(byId.get("T1"), "Z").delay).toBe(120); // se propaga el último conocido
    expect(delayForStop(byId.get("T2"), "A").cancelled).toBe(true);
    expect(delayForStop(undefined, "A")).toEqual({ delay: null, skipped: false, cancelled: false });
  });
});

describe("destino de una salida", () => {
  it("usa el headsign o el final del nombre de la ruta", async () => {
    const { destinationOf } = await import("@/components/transport/live-departures");
    expect(destinationOf({ headsign: "Grau", route_long_name: "UJI – Grau" })).toBe("Grau");
    expect(destinationOf({ headsign: null, route_long_name: "Valencia Nord -Castello de la Plana" })).toBe("Castello de la Plana");
    expect(destinationOf({ headsign: null, route_long_name: "Castello de la Plana -Valencia Nord" })).toBe("Valencia Nord");
    expect(destinationOf({ headsign: null, route_long_name: "Circular" })).toBe("Circular");
  });
});

describe("próximo día con horario", () => {
  it("devuelve las salidas de una fecha concreta solo si el servicio está activo", async () => {
    const { departuresOnDate } = await import("@/lib/sources/gtfs/query");
    const cd = feed.calendar_dates.find((c) => c.exception_type === 1)!;
    const iso = `${cd.date.slice(0, 4)}-${cd.date.slice(4, 6)}-${cd.date.slice(6, 8)}`;
    const trip = feed.trips.find((t) => t.service_id === cd.service_id)!;
    const st = feed.stop_times.find((s) => s.trip_id === trip.trip_id)!;
    const items = departuresOnDate(feed, st.stop_id, iso, 50);
    expect(items.length).toBeGreaterThan(0);
    expect(items.every((d) => d.service_date === iso && !d.realtime)).toBe(true);
    for (let i = 1; i < items.length; i++) expect(items[i].seconds).toBeGreaterThanOrEqual(items[i - 1].seconds);
    expect(departuresOnDate(feed, st.stop_id, "2031-01-01")).toEqual([]);
  });
});

describe("GTFS urbano vía NAP", () => {
  it("elige URL y cabeceras según las variables de entorno", async () => {
    const { urbanGtfsRequest, NAP_DOWNLOAD_URL } = await import("@/lib/sources/gtfs-urban");
    const prev = { key: process.env.NAP_API_KEY, url: process.env.URBAN_GTFS_URL };
    delete process.env.NAP_API_KEY;
    delete process.env.URBAN_GTFS_URL;
    expect(urbanGtfsRequest()).toBeNull();
    process.env.NAP_API_KEY = "clave";
    expect(urbanGtfsRequest()).toEqual({ url: NAP_DOWNLOAD_URL, headers: { ApiKey: "clave", "X-Api-Key": "clave" } });
    process.env.URBAN_GTFS_URL = "https://ejemplo.test/gtfs.zip";
    expect(urbanGtfsRequest()).toEqual({ url: "https://ejemplo.test/gtfs.zip", headers: {} });
    if (prev.key) process.env.NAP_API_KEY = prev.key; else delete process.env.NAP_API_KEY;
    if (prev.url) process.env.URBAN_GTFS_URL = prev.url; else delete process.env.URBAN_GTFS_URL;
  });
});
