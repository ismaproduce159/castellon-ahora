import "server-only";
import { createMemoryImageStore, createSupabaseImageStore, enrichImages, type EnrichResult } from "@/lib/images/enrich";
import { getSupabaseAdmin } from "@/lib/supabase/admin";
import { ensureSeeded } from "./bootstrap";
import { invalidateMemo } from "./cache";
import { isDbMode } from "./sync";

export type { EnrichResult };

/** Enriquecimiento de fotos desde la app (cron / admin): elige el almacén según el modo. */
export async function enrichPlaceImages(opts: { limit?: number; budgetMs?: number } = {}): Promise<EnrichResult> {
  const store = isDbMode() ? createSupabaseImageStore(getSupabaseAdmin()!) : createMemoryImageStore(ensureSeeded().places);
  const result = await enrichImages(store, opts);
  if (result.found) invalidateMemo("places:");
  return result;
}
