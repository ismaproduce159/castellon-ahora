import { NextResponse } from "next/server";
import { withHandler } from "@/lib/api";
import { getTucsArrivals, TUCS_LIVE_DISCLAIMER, TUCS_LIVE_SOURCE } from "@/lib/realtime/tucs-live";

export const dynamic = "force-dynamic";

/**
 * GET /api/transport/live/tucs?stop=45 — llegadas en tiempo real del bus urbano (widget público de tucs.es, no oficial).
 * Envoltura estable: { data | error, fetchedAt, source, cached, disclaimer }.
 */
export async function GET(req: Request) {
  return withHandler("transport.live.tucs", async () => {
    const stop = (new URL(req.url).searchParams.get("stop") ?? "").trim();
    if (!/^\d{1,4}$/.test(stop)) return NextResponse.json({ error: "Indica ?stop= con el número de parada TUCS (1-999)", fetchedAt: new Date().toISOString(), source: TUCS_LIVE_SOURCE, cached: false }, { status: 400 });
    try {
      const r = await getTucsArrivals(stop);
      return NextResponse.json({ data: { stop_code: r.stop_code, arrivals: r.arrivals, available: r.available, message: r.message, latency_ms: r.latency_ms }, fetchedAt: r.fetched_at, source: r.source, cached: r.cached, disclaimer: TUCS_LIVE_DISCLAIMER }, { headers: { "Cache-Control": "public, s-maxage=30, stale-while-revalidate=30" } });
    } catch (err) {
      return NextResponse.json({ error: `tucs.es no disponible: ${err instanceof Error ? err.message : String(err)}`, fetchedAt: new Date().toISOString(), source: TUCS_LIVE_SOURCE, cached: false, disclaimer: TUCS_LIVE_DISCLAIMER }, { status: 503, headers: { "Cache-Control": "no-store" } });
    }
  });
}
