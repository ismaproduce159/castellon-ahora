import { describe, expect, it } from "vitest";
import { normalizeRentalSubmission } from "@/lib/sources/manual";
import { computeFraudFlags, publicLocation } from "@/lib/data/rentals";
import { DEMO_RENTALS } from "@/lib/data/seed-demo";
import { RentalFiltersSchema } from "@/lib/schemas";

const valid = {
  title: "Piso luminoso de 2 habitaciones",
  description: "Piso reformado con cocina equipada, muy luminoso y bien comunicado con el centro.",
  rental_type: "LONG_TERM",
  property_type: "PISO",
  price: 700,
  deposit: 700,
  bedrooms: 2,
  bathrooms: 1,
  area_m2: 70,
  floor: "3º",
  elevator: true,
  furnished: true,
  pets_allowed: false,
  air_conditioning: true,
  heating: false,
  terrace: false,
  balcony: true,
  parking: false,
  pool: false,
  accessible: false,
  address_public: null,
  zone_slug: "centro",
  postal_code: "12001",
  latitude: 39.986,
  longitude: -0.037,
  location_precision: "APPROXIMATE",
  available_from: "2026-10-01",
  minimum_stay: null,
  contact_name: "Ana",
  contact_phone: "600 123 456",
  contact_email: "ana@example.com",
  whatsapp: null,
  agency_name: null,
  owner_type: "PRIVATE_OWNER",
  accept_terms: true,
};

describe("alquileres", () => {
  it("normaliza un envío válido a PENDING con slug y teléfono normalizado", () => {
    const l = normalizeRentalSubmission(valid, { now: new Date("2026-09-06T00:00:00Z") });
    expect(l.status).toBe("PENDING");
    expect(l.slug).toMatch(/^piso-luminoso-de-2-habitaciones-[a-f0-9]{6}$/);
    expect(l.contact_phone).toBe("+34600123456");
    expect(l.expires_at).toBe("2026-11-05T00:00:00.000Z");
    expect(l.is_demo).toBe(false);
  });
  it("rechaza sin aceptar términos o con honeypot", () => {
    expect(() => normalizeRentalSubmission({ ...valid, accept_terms: false })).toThrow();
    expect(() => normalizeRentalSubmission({ ...valid, website: "spam" })).toThrow();
    expect(() => normalizeRentalSubmission({ ...valid, price: -5 })).toThrow();
  });
  it("detecta duplicados y teléfonos repetidos", () => {
    const l = normalizeRentalSubmission(valid);
    const existing = Array.from({ length: 6 }, (_, i) => ({ ...l, id: `x${i}`, status: "PUBLISHED" as const }));
    const flags = computeFraudFlags({ ...l, id: "new" }, existing).map((f) => f.code);
    expect(flags).toContain("DUPLICATE_TITLE");
    expect(flags).toContain("PHONE_REUSED");
  });
  it("aproxima la ubicación pública", () => {
    const r = DEMO_RENTALS[0];
    const p = publicLocation(r);
    expect(p.latitude).not.toBe(r.latitude);
    expect(Math.abs(p.latitude! - r.latitude!)).toBeLessThan(0.01);
    expect(publicLocation({ ...r, location_precision: "DISTRICT_ONLY" }).latitude).toBeNull();
    expect(publicLocation({ ...r, location_precision: "EXACT" }).latitude).toBe(r.latitude);
  });
  it("coacciona filtros desde query string", () => {
    const f = RentalFiltersSchema.parse({ max_price: "800", bedrooms: "2", pets: "true", sort: "price_asc" });
    expect(f).toMatchObject({ max_price: 800, bedrooms: 2, pets: true, sort: "price_asc", page: 1 });
  });
});
