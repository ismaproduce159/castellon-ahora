import { z } from "zod";
import { isoDateTime, latitude, longitude, timestamps } from "./common";

export const DISCOUNT_TYPES = ["PERCENTAGE", "FIXED_AMOUNT", "FREE_ITEM", "TWO_FOR_ONE", "SPECIAL_PRICE", "OTHER"] as const;
export const DiscountType = z.enum(DISCOUNT_TYPES);
export type DiscountType = z.infer<typeof DiscountType>;

export const PROMOTION_STATUSES = ["DRAFT", "PENDING", "ACTIVE", "PAUSED", "EXPIRED", "REJECTED"] as const;
export const PromotionStatus = z.enum(PROMOTION_STATUSES);
export type PromotionStatus = z.infer<typeof PromotionStatus>;

export const REDEMPTION_METHODS = ["CODE", "QR", "SHOW_SCREEN", "LINK"] as const;
export const RedemptionMethod = z.enum(REDEMPTION_METHODS);

export const PromotionSchema = z.object({
  id: z.string(),
  business_id: z.string().nullable(),
  business_name: z.string(),
  place_id: z.string().nullable().default(null),
  title: z.string().min(4).max(120),
  slug: z.string(),
  description: z.string().nullable(),
  conditions: z.string().nullable(),
  discount_type: DiscountType,
  discount_value: z.number().nullable(),
  /** Texto corto de la oferta: "10 % en tu cena" */
  headline: z.string().max(80).nullable(),
  promo_code: z.string().max(40).nullable(),
  redemption_methods: z.array(RedemptionMethod).default(["CODE", "QR"]),
  redirect_url: z.string().nullable(),
  start_at: isoDateTime,
  end_at: isoDateTime.nullable(),
  maximum_redemptions: z.number().int().positive().nullable(),
  current_redemptions: z.number().int().nonnegative().default(0),
  featured: z.boolean().default(false),
  sponsored: z.boolean().default(false),
  web_exclusive: z.boolean().default(true),
  status: PromotionStatus.default("PENDING"),
  terms: z.string().nullable(),
  image_url: z.string().nullable(),
  category: z.string().nullable(),
  district: z.string().nullable(),
  latitude: latitude.nullable(),
  longitude: longitude.nullable(),
  is_demo: z.boolean().default(false),
  ...timestamps,
});
export type Promotion = z.infer<typeof PromotionSchema>;
export type PromotionInput = z.input<typeof PromotionSchema>;

export const PromotionRedemptionSchema = z.object({
  id: z.string(),
  promotion_id: z.string(),
  anonymous_session_id: z.string(),
  user_id: z.string().nullable(),
  code: z.string(),
  token: z.string(),
  created_at: isoDateTime,
  redeemed_at: isoDateTime.nullable(),
  business_confirmed: z.boolean().default(false),
  metadata: z.record(z.string(), z.unknown()).nullable(),
});
export type PromotionRedemption = z.infer<typeof PromotionRedemptionSchema>;

export function isPromotionActive(p: Pick<Promotion, "status" | "start_at" | "end_at" | "maximum_redemptions" | "current_redemptions">, now = new Date()): boolean {
  if (p.status !== "ACTIVE") return false;
  if (new Date(p.start_at) > now) return false;
  if (p.end_at && new Date(p.end_at) < now) return false;
  if (p.maximum_redemptions !== null && p.current_redemptions >= p.maximum_redemptions) return false;
  return true;
}

export function describeDiscount(p: Pick<Promotion, "discount_type" | "discount_value" | "headline">): string {
  if (p.headline) return p.headline;
  switch (p.discount_type) {
    case "PERCENTAGE":
      return `${p.discount_value ?? ""} % de descuento`;
    case "FIXED_AMOUNT":
      return `${p.discount_value ?? ""} € de descuento`;
    case "FREE_ITEM":
      return "Regalo incluido";
    case "TWO_FOR_ONE":
      return "2x1";
    case "SPECIAL_PRICE":
      return `Precio especial ${p.discount_value ?? ""} €`;
    default:
      return "Oferta especial";
  }
}
