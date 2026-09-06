import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { _resetTucsLive, getTucsArrivals, getTucsLiveStatus, parseTucsArrivals } from "@/lib/realtime/tucs-live";

const NO_DATA = JSON.stringify({ infoLines: '<style>.x{}</style><div class="wpb_wrapper"><p>Actualmente no disponemos de la información indicada. Disculpe las molestias.</p></div>' });
const HTML_ROWS = JSON.stringify({ infoLines: '<div class="realtime"><div class="row"><span class="line">L4</span><span>Grup Grapa - Quadra Morteràs</span><span>5 Min.</span><span>Aprox. 12:34</span></div><div class="row"><span class="line">L 9</span><span>Estació intermodal</span><span>12 Min.</span></div><div class="row"><span>LGN</span><span>Grau</span><span>Aprox. 12:55</span></div></div>' });
const PLAIN = "LÍNEA L4 · 5 Min. Aprox. 12:34\nLÍNEA L6 · Inminente\nLínea L17 · 20 min. aprox. 12:50";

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
