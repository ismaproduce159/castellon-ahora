import { ok, withHandler } from "@/lib/api";
import { getLiveVehicles } from "@/lib/data/realtime";
import { TransportKind } from "@/lib/schemas";

export const dynamic = "force-dynamic";

/**
 * GET /api/transport/realtime?kind=CERCANIAS — vehículos en circulación (GTFS-RT) limitados a nuestras líneas.
 * Hoy: trenes de Cercanías (Renfe). Bus urbano y TRAM: en cuanto sus operadores publiquen GTFS-RT (variables *_GTFS_RT_*).
 */
export async function GET(req: Request) {
  return withHandler("transport.realtime", async () => {
    const kind = TransportKind.safeParse(new URL(req.url).searchParams.get("kind") ?? undefined);
    const snapshot = await getLiveVehicles(kind.success ? kind.data : undefined);
    return ok(snapshot, { cache: "public, s-maxage=15, stale-while-revalidate=30" });
  });
}
