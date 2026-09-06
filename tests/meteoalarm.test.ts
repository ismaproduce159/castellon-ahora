import { readFileSync } from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";
import { extractWarnings, type MeteoalarmFeed } from "@/lib/sources/meteoalarm";

const feed = JSON.parse(readFileSync(path.join(__dirname, "fixtures", "meteoalarm-sample.json"), "utf8")) as MeteoalarmFeed;
const at = new Date("2026-09-02T12:00:00+02:00");

describe("Meteoalarm (AEMET)", () => {
  it("descarta avisos de nivel verde (sin riesgo) aunque sean de la zona", () => {
    expect(extractWarnings(feed, at)).toHaveLength(0); // solo hay verdes para ES245/ES865
  });
  it("extrae un aviso amarillo vigente para la zona indicada", () => {
    const w = extractWarnings(feed, at, new Set(["ES242"]));
    expect(w).toHaveLength(1);
    expect(w[0].level).toBe("amarillo");
    expect(w[0].phenomenon).toMatch(/lluvias/i);
    expect(w[0].valid_until).toBeTruthy();
    expect(w[0].source_url).toMatch(/aemet/);
  });
  it("descarta avisos caducados", () => {
    expect(extractWarnings(feed, new Date("2030-01-01T00:00:00Z"), new Set(["ES242"]))).toHaveLength(0);
  });
});
