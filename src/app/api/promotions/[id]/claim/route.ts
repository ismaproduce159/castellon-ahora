import { randomUUID } from "node:crypto";
import { cookies } from "next/headers";
import { NextResponse } from "next/server";
import { track } from "@/lib/data/analytics";
import { rateLimit } from "@/lib/data/leads";
import { claimPromotion } from "@/lib/data/promotions";
import { APP_URL } from "@/lib/config";

const SESSION_COOKIE = "ca_sid";

export async function POST(_req: Request, { params }: RouteContext<"/api/promotions/[id]/claim">) {
  const { id } = await params;
  const cookieStore = await cookies();
  let sid = cookieStore.get(SESSION_COOKIE)?.value;
  const isNew = !sid;
  if (!sid) sid = randomUUID();
  if (!rateLimit(`claim:${sid}`, 20, 60 * 60000)) return NextResponse.json({ error: "Demasiadas peticiones" }, { status: 429 });

  const result = await claimPromotion(id, sid);
  if ("error" in result) return NextResponse.json({ error: result.error }, { status: 400 });
  void track("promotion_claim", { entity_type: "promotion", entity_id: id, business_id: result.promotion.business_id, session_id: sid });
  const res = NextResponse.json({
    code: result.redemption.code,
    token: result.redemption.token,
    verify_url: `${APP_URL}/promociones/canje/${result.redemption.token}`,
    created_at: result.redemption.created_at,
  });
  if (isNew) res.cookies.set(SESSION_COOKIE, sid, { httpOnly: true, sameSite: "lax", path: "/", maxAge: 60 * 60 * 24 * 365, secure: process.env.NODE_ENV === "production" });
  return res;
}
