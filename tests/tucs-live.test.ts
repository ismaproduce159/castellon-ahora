import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { _resetTucsLive, getTucsArrivals, getTucsLiveStatus, parseTucsArrivals } from "@/lib/realtime/tucs-live";

const NO_DATA = JSON.stringify({ infoLines: '<style>.x{}</style><div class="wpb_wrapper"><p>Actualmente no disponemos de la información indicada. Disculpe las molestias.</p></div>' });
const HTML_ROWS = JSON.stringify({ infoLines: '<div class="realtime"><div class="row"><span class="line">L4</span><span>Grup Grapa - Quadra Morteràs</span><span>5 Min.</span><span>Aprox. 12:34</span></div><div class="row"><span class="line">L 9</span><span>Estació intermodal</span><span>12 Min.</span></div><div class="row"><span>LGN</span><span>Grau</span><span>Aprox. 12:55</span></div></div>' });
const PLAIN = "LÍNEA L4 · 5 Min. Aprox. 12:34\nLÍNEA L6 · Inminente\nLínea L17 · 20 min. aprox. 12:50";
const REAL = JSON.stringify({ infoLines: '<div class="wpb_wrapper"><p>Tiempos estimados de llegada de autobuses a la parada <strong>“120”.</strong></p></div><div class="wpb_wrapper"><p><strong>· <a href="/x?line=L10">L10</a> - </strong>16 Min. Aprox. 18:21  H.</p></div><div class="wpb_wrapper"><p><strong>· <a href="/x?line=L10">L10</a> - </strong>37 Min. Aprox. 18:41  H.</p></div>' });

describe("TUCS tiempo real (widget público)", () => {
  it("reconoce el mensaje de «sin información»", () => {
    const r = parseTucsArrivals(NO_DATA);
    expect(r.available).toBe(false);
    expect(r.arrivals).toEqual([]);
    expect(r.message).toMatch(/no disponemos/i);
  });
  it("parsea filas HTML dentro del JSON infoLines", () => {
    const r = parseTucsArrivals(HTML_ROWS);
    expect(r.available).toBe(true);
    expect(r.arrivals.map((a) => [a.line, a.minutes, a.time])).toEqual([["L4", 5, "12:34"], ["L9", 12, null], ["LGN", null, "12:55"]]);
    expect(r.arrivals[0].destination).toMatch(/Grup Grapa/);
  });
  it("parsea texto plano «LÍNEA X · N Min. Aprox. HH:MM»", () => {
    const r = parseTucsArrivals(PLAIN);
    expect(r.arrivals.map((a) => [a.line, a.minutes, a.time])).toEqual([["L6", 0, null], ["L4", 5, "12:34"], ["L17", 20, "12:50"]]);
  });
  it("parsea el formato real del widget (2026-09-07)", () => {
    const r = parseTucsArrivals(REAL);
    expect(r.available).toBe(true);
    expect(r.arrivals.map((a) => [a.line, a.minutes, a.time, a.destination])).toEqual([["L10", 16, "18:21", null], ["L10", 37, "18:41", null]]);
  });
  it("ignora menciones de línea sin tiempo y respuestas vacías", () => {
    expect(parseTucsArrivals(JSON.stringify({ infoLines: "<p>Líneas que pasan: L1, L2</p>" })).available).toBe(false);
    expect(parseTucsArrivals("").available).toBe(false);
  });
});

describe("cliente TUCS: caché, cola y reintentos", () => {
  const fetchMock = vi.fn();
  beforeEach(() => {
    _resetTucsLive();
    vi.stubGlobal("fetch", fetchMock);
    fetchMock.mockReset();
  });
  afterEach(() => vi.unstubAllGlobals());

  it("cachea 45 s por parada y comparte peticiones concurrentes", async () => {
    fetchMock.mockImplementation(() => Promise.resolve(new Response(HTML_ROWS, { status: 200 })));
    const [a, b] = await Promise.all([getTucsArrivals("45"), getTucsArrivals("45")]);
    expect(a.arrivals).toHaveLength(3);
    expect(b.arrivals).toHaveLength(3);
    const c = await getTucsArrivals("45");
    expect(c.cached).toBe(true);
    expect(fetchMock).toHaveBeenCalledTimes(1);
    expect(a.source).toMatch(/tucs\.es/);
    expect(getTucsLiveStatus().cache_hits).toBe(1);
    const init = fetchMock.mock.calls[0][1] as RequestInit;
    expect(String(init.headers && (init.headers as Record<string, string>)["User-Agent"])).not.toMatch(/bot/i);
    expect(String(init.body)).toContain("action=loadRealTimeLines");
    expect(String(init.body)).toContain("idBusStop=45");
  });
  it("reintenta ante errores y acaba lanzando con el estado registrado", async () => {
    fetchMock.mockImplementation(() => Promise.resolve(new Response("Service Unavailable", { status: 503 })));
    await expect(getTucsArrivals("7")).rejects.toThrow(/503/);
    expect(fetchMock).toHaveBeenCalledTimes(3); // 1 intento + 2 reintentos
    expect(getTucsLiveStatus().last_error).toMatch(/503/);
  }, 15_000);
  it("espaciado mínimo de un segundo entre peticiones a tucs.es", async () => {
    fetchMock.mockImplementation(() => Promise.resolve(new Response(NO_DATA, { status: 200 })));
    const t0 = Date.now();
    await Promise.all([getTucsArrivals("1"), getTucsArrivals("2")]);
    expect(Date.now() - t0).toBeGreaterThanOrEqual(900);
    expect(fetchMock).toHaveBeenCalledTimes(2);
  }, 10_000);
});

describe("cruce de llegadas tucs.es con el horario oficial", () => {
  it("asocia por línea y hora más cercana, marca retraso y añade las no asociadas", async () => {
    const { mergeTucsArrivals, arrivalSeconds } = await import("@/lib/realtime/tucs-merge");
    const base = { stop_id: "urban:45", kind: "URBANO" as const, service_date: "2026-09-07", realtime: false, delay_seconds: null, expected_time: null, expected_seconds: null, cancelled: false, headsign: null };
    const nowSec = 10 * 3600; // 10:00
    const scheduled = [
      { ...base, route_id: "urban:3304", route_short_name: "L4", route_long_name: "Grup Grapa-Quadra Morteràs", trip_id: "t1", time: "10:05", seconds: 10 * 3600 + 300 },
      { ...base, route_id: "urban:3304", route_short_name: "L4", route_long_name: "Grup Grapa-Quadra Morteràs", trip_id: "t2", time: "10:25", seconds: 10 * 3600 + 1500 },
      { ...base, route_id: "urban:3309", route_short_name: "L9", route_long_name: "Estació intermodal (circular)", trip_id: "t3", time: "10:12", seconds: 10 * 3600 + 720 },
    ];
    const arrivals = [
      { line: "L4", minutes: 8, time: null, destination: "Q. Morteràs", raw: "" }, // 10:08 → casa con t1 (+3 min)
      { line: "L9", minutes: 10, time: null, destination: null, raw: "" }, // 10:10 → casa con t3 (−2 min)
      { line: "L17", minutes: 4, time: null, destination: "Mercat", raw: "" }, // sin horario → se añade
    ];
    const routes = [{ id: "urban:3317", short_name: "L17", long_name: "Servici especial Mercat del dilluns", kind: "URBANO" as const }];
    const r = mergeTucsArrivals(scheduled, arrivals, nowSec, routes, "urban:45", "2026-09-07");
    expect(r.matched).toBe(2);
    expect(r.added).toBe(1);
    const l4 = r.items.find((d) => d.trip_id === "t1")!;
    expect(l4.realtime).toBe(true);
    expect(l4.delay_seconds).toBe(180);
    expect(l4.expected_time).toBe("10:08");
    expect(l4.headsign).toBe("Q. Morteràs");
    const l9 = r.items.find((d) => d.trip_id === "t3")!;
    expect(l9.delay_seconds).toBe(-120);
    const added = r.items.find((d) => d.trip_id.startsWith("tucs-live:L17"))!;
    expect(added).toMatchObject({ route_short_name: "L17", route_long_name: "Servici especial Mercat del dilluns", time: "10:04", realtime: true });
    expect(r.items.find((d) => d.trip_id === "t2")!.realtime).toBe(false);
    // orden por hora prevista
    expect(r.items.map((d) => d.expected_seconds ?? d.seconds)).toEqual([...r.items.map((d) => d.expected_seconds ?? d.seconds)].sort((a, b) => a - b));
    // hora HH:MM en vez de minutos, y paso por medianoche
    expect(arrivalSeconds({ line: "L1", minutes: null, time: "10:30", destination: null, raw: "" }, nowSec)).toBe(10 * 3600 + 1800);
    expect(arrivalSeconds({ line: "L1", minutes: null, time: "00:10", destination: null, raw: "" }, 23 * 3600 + 3000)).toBe(86400 + 600);
  });
});
