import { describe, expect, it } from "vitest";
import { addDays, getTodayInCastellon, gtfsTimeToSeconds, overlaps, parseSpanishDate, secondsToHHMM, toMadridParts, weekdayOf } from "@/lib/time";

describe("tiempo Europe/Madrid", () => {
  it("determina 'hoy' con la zona horaria local, no UTC", () => {
    // 23:30 UTC del sábado 5 → 01:30 del domingo 6 en Madrid (CEST)
    const t = getTodayInCastellon(new Date("2026-09-05T23:30:00Z"));
    expect(t.today).toBe("2026-09-06");
    expect(t.tomorrow).toBe("2026-09-07");
    expect(t.parts.weekday).toBe(0);
  });
  it("calcula el fin de semana correcto", () => {
    const wed = getTodayInCastellon(new Date("2026-09-09T10:00:00Z")); // miércoles
    expect(wed.weekend).toEqual({ start: "2026-09-11", end: "2026-09-13" });
    const sun = getTodayInCastellon(new Date("2026-09-13T10:00:00Z"));
    expect(sun.weekend).toEqual({ start: "2026-09-11", end: "2026-09-13" });
    expect(wed.week).toEqual({ start: "2026-09-07", end: "2026-09-13" });
  });
  it("parsea fechas españolas y compactas", () => {
    expect(parseSpanishDate("20260905")).toBe("2026-09-05");
    expect(parseSpanishDate("5/9/2026")).toBe("2026-09-05");
    expect(parseSpanishDate("2026-09-05T10:00")).toBe("2026-09-05");
    expect(parseSpanishDate("nada")).toBeNull();
  });
  it("solapa rangos y suma días", () => {
    expect(overlaps("2026-09-01", "2026-09-10", "2026-09-05", "2026-09-06")).toBe(true);
    expect(overlaps("2026-09-01", null, "2026-09-05", "2026-09-06")).toBe(false);
    expect(addDays("2026-12-31", 1)).toBe("2027-01-01");
    expect(weekdayOf("2026-09-06")).toBe(0);
  });
  it("convierte horas GTFS (>24h)", () => {
    expect(gtfsTimeToSeconds("25:10:00")).toBe(90600);
    expect(secondsToHHMM(90600)).toBe("01:10");
    expect(toMadridParts(new Date("2026-01-15T12:00:00Z")).hour).toBe(13);
  });
});
