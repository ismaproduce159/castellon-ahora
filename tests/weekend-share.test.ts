import { describe, expect, it } from "vitest";
import type { Event, WeatherDay } from "@/lib/schemas";
import { buildWeekendShareText, eventsOnDay, formatWeekendRange, weekendDays, whatsappShareUrl } from "@/lib/share/weekend";

const weekend = { start: "2026-10-16", end: "2026-10-18" };

function event(partial: Partial<Event> & Pick<Event, "title" | "start_date">): Event {
  return {
    id: partial.title,
    slug: partial.title.toLowerCase().replace(/\s+/g, "-"),
    description: null,
    short_description: null,
    end_date: null,
    start_time: null,
    end_time: null,
    venue: null,
    address: null,
    latitude: null,
    longitude: null,
    category: "otros",
    price: null,
    is_free: false,
    ticket_url: null,
    image_url: null,
    language: "es",
    official_source: true,
    featured: false,
    status: "PUBLISHED",
    source_id: "test",
    source_name: "Test",
    source_url: null,
    source_item_id: null,
    ...partial,
  } as Event;
}

const day = (over: Partial<WeatherDay>): WeatherDay => ({ date: "2026-10-17", temp_max: 24, temp_min: 15, sky: "Despejado", sky_code: null, rain_probability: 5, wind_kmh: null, wind_direction: null, humidity: null, uv_index: null, ...over });

describe("texto para compartir el fin de semana", () => {
  it("calcula viernes, sábado y domingo y el rango legible", () => {
    expect(weekendDays(weekend)).toEqual({ friday: "2026-10-16", saturday: "2026-10-17", sunday: "2026-10-18" });
    expect(formatWeekendRange(weekend)).toBe("16–18 oct");
    expect(formatWeekendRange({ start: "2026-10-30", end: "2026-11-01" })).toBe("30 oct–1 nov");
  });

  it("asigna a cada día los eventos que lo solapan, incluidos los de varios días", () => {
    const events = [event({ title: "Feria", start_date: "2026-10-15", end_date: "2026-10-18" }), event({ title: "Concierto", start_date: "2026-10-17" })];
    expect(eventsOnDay(events, "2026-10-16").map((e) => e.title)).toEqual(["Feria"]);
    expect(eventsOnDay(events, "2026-10-17").map((e) => e.title)).toEqual(["Feria", "Concierto"]);
    expect(eventsOnDay(events, "2026-10-19")).toEqual([]);
  });

  it("solo incluye en el mensaje datos que existen", () => {
    const text = buildWeekendShareText({ weekend, events: [event({ title: "Concierto", start_date: "2026-10-17" })], saturday: day({}), sunday: day({ date: "2026-10-18", sky: "Lluvia", temp_max: 19, temp_min: 13, rain_probability: 70 }), promotions: 2, url: "https://example.test/eventos-este-fin-de-semana" });
    expect(text).toBe(["Planes para este fin de semana en Castellón (16–18 oct)", "1 evento en la agenda oficial.", "• Concierto", "Tiempo · Sábado: despejado, 24°/15° · Domingo: lluvia, 19°/13°, 70 % de lluvia", "2 promociones exclusivas enseñando la web.", "https://example.test/eventos-este-fin-de-semana"].join("\n"));
  });

  it("sin previsión ni promociones omite esas líneas y limita los destacados a tres", () => {
    const events = ["A", "B", "C", "D"].map((t) => event({ title: t, start_date: "2026-10-16" }));
    const text = buildWeekendShareText({ weekend, events, promotions: 0, url: "https://example.test/x" });
    expect(text.split("\n")).toEqual(["Planes para este fin de semana en Castellón (16–18 oct)", "4 eventos en la agenda oficial.", "• A", "• B", "• C", "https://example.test/x"]);
    expect(buildWeekendShareText({ weekend, events: [], promotions: 0, url: "u" })).toContain("todavía no recoge eventos");
  });

  it("genera un enlace wa.me con el texto codificado", () => {
    expect(whatsappShareUrl("hola mundo\nhttps://x.test")).toBe("https://wa.me/?text=hola%20mundo%0Ahttps%3A%2F%2Fx.test");
  });
});
