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
