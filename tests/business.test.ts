import { beforeEach, describe, expect, it } from "vitest";
import { resetMemoryStore } from "@/lib/data/memory-store";
import { ensureSeeded } from "@/lib/data/bootstrap";
import { createBusinessClaim, listBusinessClaims, resolveBusinessClaim } from "@/lib/data/businesses";
import { createRentalAlert, listRentalAlerts } from "@/lib/data/alerts";
import { getBillingProvider, planAllows } from "@/lib/billing";
import { getNotificationProvider } from "@/lib/notifications";

describe("negocios, alertas, billing y notificaciones (modo memoria)", () => {
  beforeEach(() => {
    resetMemoryStore();
    globalThis.__castellonClaims = [];
    globalThis.__castellonAlerts = [];
  });
  it("crea y aprueba una reclamación vinculando la ficha", async () => {
    const store = ensureSeeded();
    const r = await createBusinessClaim({ business_name: "Tourist Info", place_slug: "tourist-info-castello", requester_name: "Ana", requester_email: "ana@example.com", requester_phone: "964 22 98 13", message: null });
    expect(r.ok).toBe(true);
    const claim = (await listBusinessClaims())[0];
    expect(claim.place_id).toBe("curated:tourist-info-castello");
    expect(claim.requester_phone).toBe("+34964229813");
    await resolveBusinessClaim(claim.id, "APPROVED");
    expect(store.places.get("curated:tourist-info-castello")?.business_id).toBeTruthy();
    expect((await listBusinessClaims())[0].status).toBe("APPROVED");
  });
  it("rechaza reclamaciones inválidas", async () => {
    const r = await createBusinessClaim({ business_name: "X", requester_name: "A", requester_email: "no-email" });
    expect(r.ok).toBe(false);
  });
  it("guarda alertas de alquiler con filtros coaccionados", async () => {
    const r = await createRentalAlert({ email: "a@example.com", zone_slug: "grao", max_price: "800", min_bedrooms: "2", property_type: null });
    expect(r.ok).toBe(true);
    const [a] = await listRentalAlerts();
    expect(a).toMatchObject({ zone_slug: "grao", max_price: 800, min_bedrooms: 2, active: true });
    expect((await createRentalAlert({ email: "mal" })).ok).toBe(false);
  });
  it("billing desactivado por defecto y límites por plan", async () => {
    const b = getBillingProvider();
    expect(b.enabled).toBe(false);
    await expect(b.createCheckout({ product: "featured_rental", businessId: "x", successUrl: "/", cancelUrl: "/" })).rejects.toThrow();
    expect(planAllows("FREE", "rentals", 2)).toBe(true);
    expect(planAllows("FREE", "rentals", 3)).toBe(false);
  });
  it("notificaciones sin proveedor: no envía y lo indica", async () => {
    const p = getNotificationProvider();
    expect(p.name).toBe("log");
    const r = await p.sendEmail({ to: "a@example.com", subject: "x", text: "y" });
    expect(r.ok).toBe(false);
  });
});
