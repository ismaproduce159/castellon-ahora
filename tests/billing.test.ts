import { createHmac } from "node:crypto";
import { describe, expect, it } from "vitest";
import { verifyStripeSignature } from "@/lib/billing";
import { mergeFavorites } from "@/lib/favorites-sync";

describe("firma de webhook Stripe", () => {
  const secret = "whsec_test";
  const body = '{"id":"evt_1","type":"checkout.session.completed"}';
  const sign = (t: number) => `t=${t},v1=${createHmac("sha256", secret).update(`${t}.${body}`).digest("hex")}`;
  it("acepta firmas válidas dentro de la tolerancia", () => {
    const now = 1_800_000_000_000;
    expect(verifyStripeSignature(body, sign(now / 1000), secret, 300, now)).toBe(true);
  });
  it("rechaza firmas alteradas, antiguas o ausentes", () => {
    const now = 1_800_000_000_000;
    expect(verifyStripeSignature(body + " ", sign(now / 1000), secret, 300, now)).toBe(false);
    expect(verifyStripeSignature(body, sign(now / 1000 - 1000), secret, 300, now)).toBe(false);
    expect(verifyStripeSignature(body, null, secret, 300, now)).toBe(false);
  });
});

describe("merge de favoritos", () => {
  it("une local y remoto sin duplicados y marca lo que hay que subir", () => {
    const local = [
      { type: "place" as const, id: "a", slug: "a", title: "A", saved_at: "2026-09-06T10:00:00Z" },
      { type: "event" as const, id: "e", slug: "e", title: "E", saved_at: "2026-09-05T10:00:00Z" },
    ];
    const remote = [{ entity_type: "place" as const, entity_id: "a", created_at: "2026-09-01T00:00:00Z", meta: { slug: "a", title: "A remoto" } }, { entity_type: "rental" as const, entity_id: "r", created_at: "2026-09-04T00:00:00Z", meta: { slug: "r", title: "R" } }];
    const { merged, toUpload } = mergeFavorites(local, remote);
    expect(merged.map((f) => f.id)).toEqual(["a", "e", "r"]);
    expect(merged[0].title).toBe("A"); // gana el más reciente
    expect(toUpload.map((f) => f.id)).toEqual(["e"]);
  });
});
