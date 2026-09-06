import { readFileSync } from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";
import { parseNewsListing, parseNewsSummary } from "@/lib/sources/castello-news";
import { detectTopics, newsPriority } from "@/lib/schemas";

const html = readFileSync(path.join(__dirname, "fixtures", "castello-news-listing.html"), "utf8");

describe("Noticias castello.es", () => {
  it("parsea el listado real", () => {
    const items = parseNewsListing(html);
    expect(items.length).toBeGreaterThan(3);
    for (const it of items) {
      expect(it.url).toMatch(/^https:\/\/www\.castello\.es\//);
      expect(it.url).not.toContain("redirect=");
      expect(it.title.length).toBeGreaterThan(5);
      expect(it.date).toMatch(/^\d{4}-\d{2}-\d{2}$/);
    }
    expect(items[0].categories.length).toBeGreaterThan(0);
  });
  it("extrae el primer párrafo sustantivo como resumen", () => {
    const s = parseNewsSummary('<div class="news-detail-content__body"><p>corto</p><p>4 de septiembre de 2026. Este es un párrafo suficientemente largo como para ser considerado el resumen de la noticia municipal publicada.</p></div>');
    expect(s).toMatch(/^Este es un párrafo/);
  });
  it("detecta temas prioritarios", () => {
    const topics = detectTopics("Cortes de tráfico en el Grao por las fiestas");
    expect(topics).toEqual(expect.arrayContaining(["fiestas", "grao", "trafico"]));
    expect(newsPriority(topics)).toBeGreaterThan(newsPriority(["servicios"]));
  });
});
