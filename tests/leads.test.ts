import { beforeEach, describe, expect, it } from "vitest";
import { resetMemoryStore } from "@/lib/data/memory-store";
import { ensureSeeded } from "@/lib/data/bootstrap";
import { createLead, createReport, rateLimit } from "@/lib/data/leads";
import { RentalLeadInputSchema } from "@/lib/schemas";

describe("leads y reportes (modo memoria)", () => {
  beforeEach(() => resetMemoryStore());
  it("exige email o teléfono", () => {
    expect(RentalLeadInputSchema.safeParse({ rental_listing_id: "x", name: "Ana", message: "Hola, ¿sigue disponible?", preferred_contact: "EMAIL", email: null, phone: null, utm_source: null, utm_medium: null, utm_campaign: null }).success).toBe(false);
  });
  it("crea un lead para un anuncio publicado y aumenta el contador", async () => {
    const store = ensureSeeded();
    const listing = [...store.rentals.values()][0];
    const r = await createLead({ rental_listing_id: listing.id, name: "Ana", email: "ana@example.com", phone: null, message: "Hola, ¿sigue disponible?", preferred_contact: "EMAIL", utm_source: null, utm_medium: null, utm_campaign: null });
    expect(r.ok).toBe(true);
    expect(store.leads).toHaveLength(1);
    expect(listing.leads).toBe(1);
  });
  it("ignora bots (honeypot) y anuncios inexistentes", async () => {
    ensureSeeded();
    const bot = await createLead({ rental_listing_id: "nope", name: "Bot", email: "b@example.com", phone: null, message: "spam spam spam", preferred_contact: "EMAIL", website: "http://spam", utm_source: null, utm_medium: null, utm_campaign: null });
    expect(bot.ok).toBe(true);
    const missing = await createLead({ rental_listing_id: "nope", name: "Ana", email: "a@example.com", phone: null, message: "Hola, ¿sigue disponible?", preferred_contact: "EMAIL", utm_source: null, utm_medium: null, utm_campaign: null });
    expect(missing.ok).toBe(false);
  });
  it("registra reportes y limita el ritmo", async () => {
    const store = ensureSeeded();
    const listing = [...store.rentals.values()][0];
    const r = await createReport({ rental_listing_id: listing.id, reason: "YA_ALQUILADO", details: null, reporter_email: null });
    expect(r.ok).toBe(true);
    expect(store.reports).toHaveLength(1);
    for (let i = 0; i < 3; i++) rateLimit("k", 3, 60000);
    expect(rateLimit("k", 3, 60000)).toBe(false);
  });
});
