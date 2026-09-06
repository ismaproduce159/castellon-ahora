import { beforeEach, describe, expect, it } from "vitest";
import { resetMemoryStore } from "@/lib/data/memory-store";
import { ensureSeeded } from "@/lib/data/bootstrap";
import { GET as places } from "@/app/api/places/route";
import { GET as nearby } from "@/app/api/places/nearby/route";
import { GET as rentals } from "@/app/api/rentals/route";
import { POST as submit } from "@/app/api/rentals/submit/route";
import { POST as leads } from "@/app/api/rentals/leads/route";
import { POST as analytics } from "@/app/api/analytics/route";
import { GET as beaches } from "@/app/api/beaches/route";
import { POST as sync } from "@/app/api/admin/sync/[group]/route";
import { GET as health } from "@/app/api/health/route";

const json = (url: string, body?: unknown, headers: Record<string, string> = {}) => new Request(`http://localhost${url}`, body ? { method: "POST", headers: { "Content-Type": "application/json", ...headers }, body: JSON.stringify(body) } : { headers });

describe("API interna (modo memoria)", () => {
  beforeEach(() => {
    resetMemoryStore();
    ensureSeeded();
  });
  it("GET /api/places filtra por categoría y valida parámetros", async () => {
    const ok = await (await places(json("/api/places?category=museos&limit=5"))).json();
    expect(ok.count).toBeGreaterThan(0);
    expect(ok.items.every((p: { category: string }) => p.category === "museos")).toBe(true);
    const bad = await places(json("/api/places?category=no-existe"));
    expect(bad.status).toBe(400);
  });
  it("GET /api/places/nearby ordena por distancia", async () => {
    const res = await (await nearby(json("/api/places/nearby?lat=39.986&lng=-0.037&radius=500"))).json();
    expect(res.count).toBeGreaterThan(1);
    expect(res.items[0].distance_m).toBeLessThanOrEqual(res.items[1].distance_m);
  });
  it("GET /api/rentals aplica filtros y paginación", async () => {
    const res = await (await rentals(json("/api/rentals?max_price=800&bedrooms=2&limit=10"))).json();
    expect(res.items.every((r: { price: number; bedrooms: number }) => r.price <= 800 && r.bedrooms >= 2)).toBe(true);
    expect(res.page).toBe(1);
  });
  it("POST /api/rentals/submit crea un anuncio PENDING y rechaza datos inválidos", async () => {
    const valid = { title: "Piso de prueba API", description: "Descripción suficientemente larga para pasar la validación del anuncio de prueba.", rental_type: "LONG_TERM", property_type: "PISO", price: 650, deposit: null, bedrooms: 1, bathrooms: 1, area_m2: 50, floor: null, elevator: false, furnished: false, pets_allowed: false, air_conditioning: false, heating: false, terrace: false, balcony: false, parking: false, pool: false, accessible: false, address_public: null, zone_slug: "centro", postal_code: null, latitude: null, longitude: null, location_precision: "APPROXIMATE", available_from: null, minimum_stay: null, contact_name: "Ana", contact_phone: "600123456", contact_email: null, whatsapp: null, agency_name: null, owner_type: "PRIVATE_OWNER", accept_terms: true, website: "" };
    const res = await submit(json("/api/rentals/submit", valid));
    expect(res.status).toBe(201);
    const data = await res.json();
    expect(data.status).toBe("PENDING");
    const bad = await submit(json("/api/rentals/submit", { ...valid, price: -1 }));
    expect(bad.status).toBe(422);
    const bot = await (await submit(json("/api/rentals/submit", { ...valid, website: "spam" }))).json();
    expect(bot.id).toBe("honeypot");
  });
  it("POST /api/rentals/leads valida y registra", async () => {
    const listing = [...ensureSeeded().rentals.values()][0];
    const res = await leads(json("/api/rentals/leads", { rental_listing_id: listing.id, name: "Ana", email: "ana@example.com", phone: null, message: "Hola, ¿sigue disponible?", preferred_contact: "EMAIL", utm_source: null, utm_medium: null, utm_campaign: null }));
    expect((await res.json()).ok).toBe(true);
    const bad = await leads(json("/api/rentals/leads", { rental_listing_id: listing.id, name: "A", message: "x" }));
    expect(bad.status).toBe(422);
  });
  it("POST /api/analytics exige consentimiento y evento válido", async () => {
    const skipped = await (await analytics(json("/api/analytics", { event: "phone_click" }))).json();
    expect(skipped.skipped).toBeTruthy();
    const bad = await analytics(json("/api/analytics", { event: "hack" }, { cookie: "ca_consent=all" }));
    expect(bad.status).toBe(400);
  });
  it("GET /api/beaches devuelve las tres playas", async () => {
    const res = await (await beaches()).json();
    expect(res.items.map((b: { slug: string }) => b.slug)).toEqual(["playa-del-pinar", "playa-del-gurugu", "playa-del-serradal"]);
  });
  it("POST /api/admin/sync exige CRON_SECRET o sesión admin", async () => {
    const res = await sync(json("/api/admin/sync/weather", {}), { params: Promise.resolve({ group: "weather" }) });
    expect(res.status).toBe(401);
  });
  it("GET /api/health informa del modo, la base de datos y las fuentes sin secretos", async () => {
    const res = await health();
    expect(res.status).toBe(200);
    expect(res.headers.get("cache-control")).toBe("no-store");
    const body = await res.json();
    expect(["ok", "degraded"]).toContain(body.status);
    expect(body.mode).toBe("memory");
    expect(body.db.ok).toBe(true);
    expect(body.sources.length).toBeGreaterThan(0);
    expect(body.sources.every((s: { id: string; status: string }) => typeof s.id === "string" && typeof s.status === "string")).toBe(true);
    expect(JSON.stringify(body)).not.toMatch(/sb_secret|service_role/i);
    // Las fuentes opcionales nunca degradan el estado global
    expect(body.problems.every((id: string) => !["castello_agenda", "gtfs_urban"].includes(id))).toBe(true);
  });
});
