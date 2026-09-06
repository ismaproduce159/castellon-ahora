import { describe, expect, it } from "vitest";
import { formatCredit, isFreeLicense, isNearby } from "@/lib/images/wikimedia";
import { GUIDES } from "@/content/guides";
import { BEACHES } from "@/lib/data/seed-demo";

describe("fotos libres (Wikimedia)", () => {
  it("acepta solo licencias libres", () => {
    for (const ok of ["CC BY-SA 4.0", "CC BY 3.0", "CC0", "Public domain", "cc-by-sa-2.0"]) expect(isFreeLicense(ok)).toBe(true);
    for (const ko of ["Fair use", "© Todos los derechos reservados", "", null, undefined]) expect(isFreeLicense(ko)).toBe(false);
  });
  it("formatea el crédito sin HTML", () => {
    expect(formatCredit('<a href="x">Juan Pérez</a>', "CC BY-SA 4.0")).toBe("Juan Pérez · CC BY-SA 4.0 · Wikimedia Commons");
    expect(formatCredit(null, "CC0")).toBe("CC0 · Wikimedia Commons");
  });
  it("exige coordenadas a menos de 400 m", () => {
    const grao = { latitude: 39.9794, longitude: 0.0222 };
    expect(isNearby({ lat: 39.9795, lon: 0.0225 }, grao)).toBe(true);
    expect(isNearby({ lat: 40.2145, lon: 0.2661 }, grao)).toBe(false); // «Serradal beach» de Wikidata está en otro municipio
    expect(isNearby(null, grao)).toBe(false);
    expect(isNearby({ lat: 39.9795, lon: 0.0225 }, { latitude: null, longitude: null })).toBe(false);
  });
  it("playas y guías llevan foto con atribución", () => {
    for (const b of BEACHES) {
      expect(b.image_url).toMatch(/^https:\/\/upload\.wikimedia\.org\//);
      expect(b.image_credit).toMatch(/Wikimedia Commons/);
      expect(b.image_credit_url).toMatch(/^https:\/\/commons\.wikimedia\.org\//);
    }
    for (const g of GUIDES) {
      expect(g.image?.url).toMatch(/^https:\/\/upload\.wikimedia\.org\//);
      expect(g.image?.credit).toMatch(/CC/);
    }
  });
});
