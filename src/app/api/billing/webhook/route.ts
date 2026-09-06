import { fail, ok } from "@/lib/api";
import { getBillingProvider } from "@/lib/billing";
import { recordBillingEvent } from "@/lib/data/business-owner";
import { logger } from "@/lib/logger";

/** Webhook del proveedor de pagos (firma verificada; idempotente por id de evento). */
export async function POST(req: Request) {
  const billing = getBillingProvider();
  if (!billing.enabled) return fail("Pagos desactivados", 503);
  const raw = await req.text();
  try {
    const event = await billing.parseWebhook(raw, req.headers.get("stripe-signature"));
    if (event) await recordBillingEvent(billing.name, event);
    return ok({ received: true });
  } catch (err) {
    logger.warn("billing.webhook.rejected", { error: err instanceof Error ? err.message : String(err) });
    return fail("Webhook inválido", 400);
  }
}
