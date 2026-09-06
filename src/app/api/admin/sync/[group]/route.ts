import { fail, isAuthorizedCron, ok, withHandler } from "@/lib/api";
import { getAdminSession } from "@/lib/data/admin-auth";
import { syncGroup, syncSource } from "@/lib/data/sync";
import { SYNC_GROUPS, type SyncableSourceId } from "@/lib/sources/registry";
import { enrichPlaceImages } from "@/lib/data/images";

export const maxDuration = 300;

/**
 * POST /api/admin/sync/{events|tourism|news|transport|gtfs|weather|places|images|all|<source_id>}
 * `images`: asigna fotos libres (Wikidata/Commons) a lugares sin imagen, 60 por ejecución.
 * Autorizado por CRON_SECRET (cron) o sesión de administrador.
 */
export async function POST(req: Request, { params }: RouteContext<"/api/admin/sync/[group]">) {
  return withHandler("admin.sync", async () => {
    const { group } = await params;
    const admin = isAuthorizedCron(req) ? null : await getAdminSession();
    if (!isAuthorizedCron(req) && !admin) return fail("No autorizado", 401);
    const triggeredBy = isAuthorizedCron(req) ? "cron" : `admin:${admin?.email}`;
    if (group === "images") return ok({ images: await enrichPlaceImages({ limit: 60, budgetMs: 240_000 }) });
    if (group in SYNC_GROUPS) return ok({ runs: await syncGroup(group, { triggeredBy }) });
    const single = await syncSource(group as SyncableSourceId, { triggeredBy }).catch(() => null);
    if (!single) return fail("Grupo o fuente desconocida", 404);
    return ok({ runs: [single] });
  });
}

export async function GET(req: Request, ctx: RouteContext<"/api/admin/sync/[group]">) {
  // Vercel Cron llama por GET
  if (!isAuthorizedCron(req)) return fail("No autorizado", 401);
  return POST(req, ctx);
}
