import { describe, expect, it } from "vitest";
import { describeDiscount, isPromotionActive } from "@/lib/schemas";

const base = { status: "ACTIVE" as const, start_at: "2026-01-01T00:00:00Z", end_at: "2026-12-31T00:00:00Z", maximum_redemptions: null, current_redemptions: 0 };

describe("promociones", () => {
  it("expira por fecha", () => {
    expect(isPromotionActive(base, new Date("2026-06-01"))).toBe(true);
    expect(isPromotionActive({ ...base, end_at: "2026-05-01T00:00:00Z" }, new Date("2026-06-01"))).toBe(false);
    expect(isPromotionActive({ ...base, start_at: "2027-01-01T00:00:00Z" }, new Date("2026-06-01"))).toBe(false);
  });
  it("respeta el límite de canjes y el estado", () => {
    expect(isPromotionActive({ ...base, maximum_redemptions: 10, current_redemptions: 10 }, new Date("2026-06-01"))).toBe(false);
    expect(isPromotionActive({ ...base, status: "PAUSED" }, new Date("2026-06-01"))).toBe(false);
  });
  it("describe el descuento", () => {
    expect(describeDiscount({ discount_type: "PERCENTAGE", discount_value: 10, headline: null })).toBe("10 % de descuento");
    expect(describeDiscount({ discount_type: "TWO_FOR_ONE", discount_value: null, headline: null })).toBe("2x1");
    expect(describeDiscount({ discount_type: "OTHER", discount_value: null, headline: "Postre gratis" })).toBe("Postre gratis");
  });
});
