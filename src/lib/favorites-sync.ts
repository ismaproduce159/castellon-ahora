import type { Favorite } from "@/lib/favorites";

export interface RemoteFavorite {
  entity_type: Favorite["type"];
  entity_id: string;
  created_at: string;
  /** Metadatos para mostrar sin consultar cada entidad */
  meta?: { slug: string; title: string; subtitle?: string | null; image?: string | null } | null;
}

/** Une favoritos locales y remotos sin duplicados; gana el más reciente. Función pura (testeable). */
export function mergeFavorites(local: Favorite[], remote: RemoteFavorite[]): { merged: Favorite[]; toUpload: Favorite[] } {
  const byKey = new Map<string, Favorite>();
  for (const r of remote) {
    if (!r.meta) continue;
    byKey.set(`${r.entity_type}:${r.entity_id}`, { type: r.entity_type, id: r.entity_id, slug: r.meta.slug, title: r.meta.title, subtitle: r.meta.subtitle ?? null, image: r.meta.image ?? null, saved_at: r.created_at });
  }
  const remoteKeys = new Set(byKey.keys());
  const toUpload: Favorite[] = [];
  for (const l of local) {
    const key = `${l.type}:${l.id}`;
    const prev = byKey.get(key);
    if (!prev || prev.saved_at < l.saved_at) byKey.set(key, l);
    if (!remoteKeys.has(key)) toUpload.push(l);
  }
  const merged = [...byKey.values()].sort((a, b) => b.saved_at.localeCompare(a.saved_at));
  return { merged, toUpload };
}
