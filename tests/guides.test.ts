import { describe, expect, it } from "vitest";
import { GUIDES, getGuide } from "@/content/guides";
import { EVENT_CATEGORIES, PLACE_CATEGORIES } from "@/lib/schemas";

describe("guías editoriales", () => {
  it("tienen slugs únicos, fuentes https y contenido suficiente", () => {
    const slugs = GUIDES.map((g) => g.slug);
    expect(new Set(slugs).size).toBe(slugs.length);
    for (const g of GUIDES) {
      expect(g.slug).toMatch(/^[a-z0-9-]+$/);
      expect(g.sections.length).toBeGreaterThanOrEqual(3);
      expect(g.sources.length).toBeGreaterThan(0);
      for (const s of g.sources) expect(s.url).toMatch(/^https:\/\//);
      expect(g.description.length).toBeGreaterThan(80);
      expect(g.description.length).toBeLessThan(320);
      expect(g.updated).toMatch(/^\d{4}-\d{2}-\d{2}$/);
    }
  });
  it("los bloques dinámicos usan categorías existentes", () => {
    const placeSlugs = new Set(PLACE_CATEGORIES.map((c) => c.slug));
    for (const g of GUIDES)
      for (const s of g.sections) {
        if (s.block?.type === "events" && s.block.category) expect(EVENT_CATEGORIES).toContain(s.block.category);
        if (s.block?.type === "places") expect(placeSlugs.has(s.block.category)).toBe(true);
      }
  });
  it("resuelve una guía por slug", () => {
    expect(getGuide("fiestas-de-la-magdalena")?.title).toMatch(/Magdalena/);
    expect(getGuide("no-existe")).toBeUndefined();
  });
});
