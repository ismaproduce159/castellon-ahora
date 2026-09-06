import "server-only";
import { createHmac, timingSafeEqual } from "node:crypto";
import { logger } from "@/lib/logger";

/**
 * Abstracción de cobros. Sin STRIPE_SECRET_KEY → NoopBillingProvider (pagos desactivados).
 * Con clave → StripeBillingProvider (Checkout Sessions vía API REST; precios en STRIPE_PRICE_<PRODUCTO>).
 */
export type PlanId = "FREE" | "PRO" | "AGENCY" | "PREMIUM";
export type ProductId = "featured_place" | "premium_profile" | "featured_event" | "sponsored_promotion" | "featured_rental" | "agency_premium" | "banner" | "geo_ad" | "category_ad" | "rental_lead" | "rental_listing" | "pro_subscription";
export const PRODUCT_IDS: ProductId[] = ["featured_place", "premium_profile", "featured_event", "sponsored_promotion", "featured_rental", "agency_premium", "banner", "geo_ad", "category_ad", "rental_lead", "rental_listing", "pro_subscription"];
export const PLAN_IDS: PlanId[] = ["FREE", "PRO", "AGENCY", "PREMIUM"];

export interface PlanLimits {
  rentals: number;
  promotions: number;
  featured: boolean;
  analytics: boolean;
}

export const PLAN_LIMITS: Record<PlanId, PlanLimits> = {
  FREE: { rentals: 3, promotions: 2, featured: false, analytics: false },
  PRO: { rentals: 15, promotions: 50, featured: false, analytics: true },
  AGENCY: { rentals: 100, promotions: 50, featured: false, analytics: true },
  PREMIUM: { rentals: 500, promotions: 500, featured: true, analytics: true },
};

export interface CheckoutInput {
  product: ProductId | PlanId;
  businessId: string;
  customerEmail?: string | null;
  successUrl: string;
  cancelUrl: string;
}
export interface CheckoutSession {
  url: string;
  id: string;
}
export interface BillingEvent {
  id: string;
  type: string;
  businessId: string | null;
  product: string | null;
  amountCents: number | null;
  currency: string | null;
  payload: unknown;
}

export interface BillingProvider {
  readonly name: string;
  readonly enabled: boolean;
  createCheckout(input: CheckoutInput): Promise<CheckoutSession>;
  /** Verifica la firma y devuelve el evento normalizado (o null si no es relevante). Lanza si la firma es inválida. */
  parseWebhook(rawBody: string, signature: string | null): Promise<BillingEvent | null>;
}

class NoopBillingProvider implements BillingProvider {
  readonly name = "noop";
  readonly enabled = false;
  async createCheckout(): Promise<CheckoutSession> {
    throw new Error("Los pagos no están activados todavía");
  }
  async parseWebhook(): Promise<null> {
    return null;
  }
}

/** Verificación de firma Stripe (cabecera `Stripe-Signature`: t=…,v1=…) sin SDK. */
export function verifyStripeSignature(rawBody: string, header: string | null, secret: string, toleranceSec = 300, now = Date.now()): boolean {
  if (!header) return false;
  const parts = Object.fromEntries(header.split(",").map((p) => p.split("=") as [string, string]));
  const t = parts.t;
  const v1 = parts.v1;
  if (!t || !v1) return false;
  if (Math.abs(now / 1000 - Number(t)) > toleranceSec) return false;
  const expected = createHmac("sha256", secret).update(`${t}.${rawBody}`).digest("hex");
  const a = Buffer.from(expected);
  const b = Buffer.from(v1);
  return a.length === b.length && timingSafeEqual(a, b);
}

class StripeBillingProvider implements BillingProvider {
  readonly name = "stripe";
  readonly enabled = true;
  constructor(private readonly secretKey: string, private readonly webhookSecret: string) {}

  private priceFor(product: string): string | null {
    return process.env[`STRIPE_PRICE_${product.toUpperCase()}`] ?? null;
  }

  async createCheckout(input: CheckoutInput): Promise<CheckoutSession> {
    const price = this.priceFor(input.product);
    if (!price) throw new Error(`Precio no configurado: STRIPE_PRICE_${input.product.toUpperCase()}`);
    const isPlan = (PLAN_IDS as string[]).includes(input.product);
    const body = new URLSearchParams({
      mode: isPlan ? "subscription" : "payment",
      "line_items[0][price]": price,
      "line_items[0][quantity]": "1",
      success_url: input.successUrl,
      cancel_url: input.cancelUrl,
      "metadata[business_id]": input.businessId,
      "metadata[product]": input.product,
      ...(input.customerEmail ? { customer_email: input.customerEmail } : {}),
    });
    const res = await fetch("https://api.stripe.com/v1/checkout/sessions", { method: "POST", headers: { Authorization: `Bearer ${this.secretKey}`, "Content-Type": "application/x-www-form-urlencoded" }, body });
    const data = (await res.json()) as { id?: string; url?: string; error?: { message: string } };
    if (!res.ok || !data.url || !data.id) throw new Error(data.error?.message ?? "No se pudo crear la sesión de pago");
    logger.info("billing.checkout.created", { id: data.id, product: input.product, businessId: input.businessId });
    return { id: data.id, url: data.url };
  }

  async parseWebhook(rawBody: string, signature: string | null): Promise<BillingEvent | null> {
    if (!this.webhookSecret) throw new Error("STRIPE_WEBHOOK_SECRET no configurada");
    if (!verifyStripeSignature(rawBody, signature, this.webhookSecret)) throw new Error("Firma de webhook inválida");
    const event = JSON.parse(rawBody) as { id: string; type: string; data: { object: Record<string, unknown> } };
    const obj = event.data.object;
    const metadata = (obj.metadata ?? {}) as Record<string, string>;
    if (!["checkout.session.completed", "invoice.paid", "customer.subscription.deleted"].includes(event.type)) return null;
    return {
      id: event.id,
      type: event.type,
      businessId: metadata.business_id ?? null,
      product: metadata.product ?? null,
      amountCents: typeof obj.amount_total === "number" ? obj.amount_total : null,
      currency: typeof obj.currency === "string" ? obj.currency : null,
      payload: obj,
    };
  }
}

let billing: BillingProvider | null = null;
export function getBillingProvider(): BillingProvider {
  if (billing) return billing;
  const key = process.env.STRIPE_SECRET_KEY;
  billing = key ? new StripeBillingProvider(key, process.env.STRIPE_WEBHOOK_SECRET ?? "") : new NoopBillingProvider();
  return billing;
}

export function planAllows(plan: PlanId, kind: "rentals" | "promotions", current: number): boolean {
  return current < PLAN_LIMITS[plan][kind];
}
