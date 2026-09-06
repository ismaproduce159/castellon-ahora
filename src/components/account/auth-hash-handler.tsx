"use client";
import { useRouter } from "next/navigation";
import { useEffect } from "react";
import { getSupabaseBrowserClient } from "@/lib/supabase/client";

/**
 * Si un enlace mágico aterriza en cualquier página con `#access_token=…&refresh_token=…`
 * (flujo implícito de Supabase), fija la sesión explícitamente (cookies vía @supabase/ssr),
 * limpia el fragmento y refresca la vista. Sin fragmento no hace nada.
 */
export function AuthHashHandler() {
  const router = useRouter();
  useEffect(() => {
    if (!window.location.hash.includes("access_token")) return;
    const supabase = getSupabaseBrowserClient();
    if (!supabase) return;
    const params = new URLSearchParams(window.location.hash.slice(1));
    const access_token = params.get("access_token");
    const refresh_token = params.get("refresh_token");
    if (!access_token || !refresh_token) return;
    let cancelled = false;
    supabase.auth.setSession({ access_token, refresh_token }).then(({ error }) => {
      if (cancelled) return;
      if (error) {
        console.error("auth.setSession", error.message);
        return;
      }
      history.replaceState(null, "", window.location.pathname + window.location.search);
      router.refresh();
    });
    return () => {
      cancelled = true;
    };
  }, [router]);
  return null;
}
