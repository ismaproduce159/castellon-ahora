import { readFileSync } from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";
import { createCastelloTourismAdapter, parseTourismEventHtml } from "@/lib/sources/castello-tourism";
import { MemorySink } from "@/lib/sources/memory-sink";
import { createMemoryStore } from "@/lib/data/memory-store";
import type { SyncContext } from "@/lib/sources/types";
import { logger } from "@/lib/logger";

const html = readFileSync(path.join(__dirname, "fixtures", "tourism-agenda-item.html"), "utf8");
const ctx = (): SyncContext => ({ sink: new MemorySink(createMemoryStore()), now: new Date("2026-09-06T08:00:00Z"), log: logger, runId: "t", triggeredBy: "test", warnings: [] });

describe("Castelló Turismo", () => {
  it("extrae fechas, lugar, coordenadas y categoría del HTML real", () => {
    const p = parseTourismEventHtml(html);
    expect(p.start_date).toBe("2026-09-05");
    expect(p.end_date).toBe("2026-09-05");
    expect(p.venue).toBe("Plaza de Sète");
    expect(p.address).toContain("Grao");
    expect(p.latitude).toBeCloseTo(39.9716, 3);
    expect(p.longitude).toBeCloseTo(0.0141, 3);
    expect(p.category).toBe("CULTURA");
    expect(p.description).toContain("Tren Panorámico");
  });
  it("normaliza, deduplica y valida eventos", () => {
    const adapter = createCastelloTourismAdapter();
    const parsed = parseTourismEventHtml(html);
    const base = { ...parsed, external_id: "5507", slug: "tren", link: "https://castellonturismo.org/agenda/tren/", modified: "2026-09-04T16:20:22", image_url: null, title: parsed.title ?? "Tren Panorámico" };
    const items = adapter.normalize([base, { ...base, external_id: "9999" }], ctx());
    expect(items).toHaveLength(1);
    expect(items[0].is_free).toBe(true);
    expect(items[0].category).toBe("cultura");
    expect(items[0].source_url).toBe(base.link);
    expect(items[0].source_hash).toBeTruthy();
    const { valid, invalid } = adapter.validate(items, ctx());
    expect(valid).toHaveLength(1);
    expect(invalid).toHaveLength(0);
  });
  it("descarta eventos sin fecha", () => {
    const adapter = createCastelloTourismAdapter();
    const items = adapter.normalize([{ external_id: "1", slug: "x", link: "https://x", modified: "", image_url: null, title: "Sin fecha", category: null, start_date: null, end_date: null, venue: null, address: null, latitude: null, longitude: null, description: null }], ctx());
    expect(items).toHaveLength(0);
  });
});
