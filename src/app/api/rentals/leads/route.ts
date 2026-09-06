import { fail, ok, rateKeyFromRequest, withHandler } from "@/lib/api";
import { track } from "@/lib/data/analytics";
import { createLead } from "@/lib/data/leads";

export async function POST(req: Request) {
  return withHandler("rentals.leads", async () => {
    const body = await req.json().catch(() => null);
    if (!body) return fail("JSON inválido");
    const result = await createLead(body, { rateKey: rateKeyFromRequest(req) });
    if (!result.ok) return fail(result.error, 422);
    void track("rental_lead", { entity_type: "rental", entity_id: String(body.rental_listing_id) });
    return ok({ ok: true });
  });
}
