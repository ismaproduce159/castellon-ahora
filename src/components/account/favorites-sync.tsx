"use client";
import { useEffect, useRef, useState } from "react";
import { getFavorites, toggleFavorite, useFavorites } from "@/lib/favorites";
import { mergeFavorites, type RemoteFavorite } from "@/lib/favorites-sync";
import { getSupabaseBrowserClient } from "@/lib/supabase/client";

type RemoteRow = { user_id: string; entity_type: string; entity_id: string; created_at: string; meta: Record<string, unknown> };

/**
 * Con sesión iniciada, sincroniza favoritos locales ↔ tabla user_favorites (RLS: solo filas propias).
 * 1) Al montar: fusiona remoto + local (una sola vez, protegido frente al doble montaje de StrictMode).
 * 2) Después: cada cambio local se refleja en remoto (altas y bajas).
 * Sin sesión no hace nada: los favoritos siguen en localStorage.
 */
export function FavoritesSync({ userId }: { userId: string }) {
  const favorites = useFavorites();
  const [status, setStatus] = useState<"syncing" | "done" | "error">("syncing");
  const started = useRef(false);

  useEffect(() => {
    if (started.current) return;
    started.current = true;
    const supabase = getSupabaseBrowserClient();
    (async () => {
      if (!supabase) return setStatus("error");
      const { data, error } = await supabase.from("user_favorites").select("entity_type, entity_id, created_at, meta").eq("user_id", userId);
      if (error) {
        console.error("favorites.sync", error.message);
        return setStatus("error");
      }
      const { merged, toUpload } = mergeFavorites(getFavorites(), (data ?? []) as RemoteFavorite[]);
      if (toUpload.length) {
        const rows: RemoteRow[] = toUpload.map((f) => ({ user_id: userId, entity_type: f.type, entity_id: f.id, created_at: f.saved_at, meta: { slug: f.slug, title: f.title, subtitle: f.subtitle ?? null, image: f.image ?? null } }));
        const { error: upErr } = await supabase.from("user_favorites").upsert(rows, { onConflict: "user_id,entity_type,entity_id" });
        if (upErr) console.error("favorites.upload", upErr.message);
      }
      // Trae al dispositivo los favoritos remotos que faltan
      const localKeys = new Set(getFavorites().map((f) => `${f.type}:${f.id}`));
      for (const f of merged) if (!localKeys.has(`${f.type}:${f.id}`)) toggleFavorite(f);
      setStatus("done");
    })();
  }, [userId]);

  // Cambios posteriores: reflejar altas/bajas en remoto (solo tras la fusión inicial)
  const lastPushed = useRef<string>("");
  useEffect(() => {
    if (status !== "done") return;
    const supabase = getSupabaseBrowserClient();
    if (!supabase) return;
    const signature = favorites.map((f) => `${f.type}:${f.id}`).sort().join("|");
    if (signature === lastPushed.current) return;
    lastPushed.current = signature;
    (async () => {
      const { data } = await supabase.from("user_favorites").select("entity_type, entity_id").eq("user_id", userId);
      const remote = new Set(((data ?? []) as Array<{ entity_type: string; entity_id: string }>).map((r) => `${r.entity_type}:${r.entity_id}`));
      const local = new Set(favorites.map((f) => `${f.type}:${f.id}`));
      const add = favorites.filter((f) => !remote.has(`${f.type}:${f.id}`));
      const remove = [...remote].filter((k) => !local.has(k));
      if (add.length) await supabase.from("user_favorites").upsert(add.map((f) => ({ user_id: userId, entity_type: f.type, entity_id: f.id, created_at: f.saved_at, meta: { slug: f.slug, title: f.title, subtitle: f.subtitle ?? null, image: f.image ?? null } })), { onConflict: "user_id,entity_type,entity_id" });
      for (const k of remove) {
        const [t, ...rest] = k.split(":");
        await supabase.from("user_favorites").delete().eq("user_id", userId).eq("entity_type", t).eq("entity_id", rest.join(":"));
      }
    })();
  }, [favorites, userId, status]);

  return <p className="text-xs text-muted-foreground">{status === "syncing" ? "Sincronizando favoritos…" : status === "done" ? "Favoritos sincronizados con tu cuenta." : "No se pudieron sincronizar los favoritos."}</p>;
}
