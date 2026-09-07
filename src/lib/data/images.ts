import "server-only";
import { createMemoryImageStore, createSupabaseImageStore, enrichImages, type EnrichResult } from "@/lib/images/enrich";
import { mirrorNewsImages, mirrorPlaceImages } from "@/lib/images/mirror";
import { getSupabaseAdmin } from "@/lib/supabase/admin";
import { ensureSeeded } from "./bootstrap";
import { invalidateMemo } from "./cache";
import { isDbMode } from "./sync";

export type { EnrichResult };

/** Enriquecimiento de fotos desde la app (cron / admin): elige el almacén según el modo. */
export async function enrichPlaceImages(opts: { limit?: number; budgetMs?: number } = {}): Promise<EnrichResult & { news?: { checked: number; mirrored: number; failed: number }; places?: { checked: number; mirrored: number; failed: number } }> {
  const store = isDbMode() ? createSupabaseImageStore(getSupabaseAdmin()!) : createMemoryImageStore(ensureSeeded().places);
  const result = await enrichImages(store, opts);
  if (result.found) invalidateMemo("places:");
  if (isDbMode()) {
    // Noticias cuya foto aún apunta a la fuente (filas anteriores a la copia automática)
    const news = await mirrorNewsImages(getSupabaseAdmin()!, 40).catch(() => ({ checked: 0, mirrored: 0, failed: 0 }));
    if (news.mirrored) invalidateMemo("news");
    // Lugares con foto de Commons aún sin copiar a Storage
    const places = await mirrorPlaceImages(getSupabaseAdmin()!, 40).catch(() => ({ checked: 0, mirrored: 0, failed: 0 }));
    if (places.mirrored) invalidateMemo("places:");
    return { ...result, news, places };
  }
  return result;
}
