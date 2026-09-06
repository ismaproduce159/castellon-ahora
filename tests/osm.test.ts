import { readFileSync } from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";
import { categorize, createOsmPlacesAdapter, districtFor, normalizeOsmElement, type OverpassResponse } from "@/lib/sources/osm-places";
import { MemorySink } from "@/lib/sources/memory-sink";
import { createMemoryStore } from "@/lib/data/memory-store";
import { logger } from "@/lib/logger";

const data = JSON.parse(readFileSync(path.join(__dirname, "fixtures", "overpass-sample.json"), "utf8")) as OverpassResponse;

describe("OpenStreetMap (Overpass)", () => {
  it("categoriza etiquetas OSM en la taxonomía propia", () => {
    expect(categorize({ amenity: "restaurant", cuisine: "sushi" })?.category).toBe("sushi");
    expect(categorize({ amenity: "restaurant", cuisine: "paella;spanish" })?.category).toBe("arroces");
    expect(categorize({ amenity: "cafe" })?.category).toBe("cafeterias");
    expect(categorize({ tourism: "museum" })?.category).toBe("museos");
    expect(categorize({ leisure: "park" })?.category).toBe("parques");
    expect(categorize({ shop: "bakery" })).toBeNull();
  });
  it("normaliza elementos reales con procedencia y zona", () => {
    const now = "2026-09-06T10:00:00.000Z";
    const places = data.elements.map((e) => normalizeOsmElement(e, now, null)).filter((p): p is NonNullable<typeof p> => p !== null);
    expect(places.length).toBeGreaterThan(5);
    for (const p of places) {
      expect(p.id).toMatch(/^osm:(node|way|relation)\/\d+$/);
      expect(p.source_url).toMatch(/openstreetmap\.org/);
      expect(p.source_type).toBe("open_data");
      expect(p.verified).toBe(false);
      expect(p.latitude).not.toBeNull();
    }
    expect(districtFor(39.986, -0.037)).toBe("Centro");
    expect(districtFor(40.5, 0)).toBeNull();
  });
  it("descarta lugares de otros municipios y los ya curados", () => {
    const now = "2026-09-06T10:00:00.000Z";
    expect(normalizeOsmElement({ type: "node", id: 1, lat: 39.99, lon: -0.04, tags: { amenity: "bar", name: "Bar X", "addr:city": "Almassora" } }, now, null)).toBeNull();
    expect(normalizeOsmElement({ type: "node", id: 2, lat: 39.986, lon: -0.037, tags: { historic: "monument", name: "El Fadrí" } }, now, null)).toBeNull();
  });
  it("valida y guarda en el sink", async () => {
    const adapter = createOsmPlacesAdapter();
    const sink = new MemorySink(createMemoryStore());
    const ctx = { sink, now: new Date("2026-09-06T10:00:00Z"), log: logger, runId: "t", triggeredBy: "test", warnings: [] };
    const parsed = await adapter.parse(data, ctx);
    const items = adapter.normalize(parsed, ctx);
    const { valid, invalid } = adapter.validate(items, ctx);
    expect(invalid).toHaveLength(0);
    const r = await adapter.save(valid, ctx);
    expect(r.created).toBe(valid.length);
  });
});
