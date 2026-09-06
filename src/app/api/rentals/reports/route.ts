import { fail, ok, rateKeyFromRequest, withHandler } from "@/lib/api";
import { createReport } from "@/lib/data/leads";

export async function POST(req: Request) {
  return withHandler("rentals.reports", async () => {
    const body = await req.json().catch(() => null);
    if (!body) return fail("JSON inválido");
    const result = await createReport(body, { rateKey: rateKeyFromRequest(req) });
    if (!result.ok) return fail(result.error, 422);
    return ok({ ok: true });
  });
}
