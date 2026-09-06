import { describe, expect, it } from "vitest";
import { expandQuery, fuzzyScore } from "@/lib/data/search";

describe("búsqueda", () => {
  it("expande sinónimos", () => {
    expect(expandQuery("piso grao")).toEqual(expect.arrayContaining(["piso grao", "apartamento grao", "piso grau"]));
    expect(expandQuery("bus")).toEqual(expect.arrayContaining(["autobus", "tucs"]));
  });
  it("tolera errores tipográficos", () => {
    expect(fuzzyScore("Planetario de Castellón", "planetari")).toBeGreaterThan(0.6);
    expect(fuzzyScore("Concatedral de Santa María", "catedral")).toBeGreaterThan(0.5);
    expect(fuzzyScore("Playa del Pinar", "xyz")).toBeLessThan(0.2);
  });
});
