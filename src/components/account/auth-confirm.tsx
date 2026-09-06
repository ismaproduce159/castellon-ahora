"use client";
import { useRouter, useSearchParams } from "next/navigation";
import { useEffect, useState } from "react";
import { getSupabaseBrowserClient } from "@/lib/supabase/client";

/** Procesa el fragmento `#access_token…` del enlace mágico (flujo implícito) y redirige a `next`. */
export function AuthConfirm() {
  const router = useRouter();
  const params = useSearchParams();
  const [error, setError] = useState<string | null>(null);
  useEffect(() => {
    const supabase = getSupabaseBrowserClient();
    if (!supabase) {
      queueMicrotask(() => setError("Supabase no configurado"));
      return;
    }
    const nextParam = params.get("next") ?? "/cuenta";
    const next = nextParam.startsWith("/") && !nextParam.startsWith("//") ? nextParam : "/cuenta";
    let done = false;
    const go = () => {
      if (done) return;
      done = true;
      router.replace(next);
      router.refresh();
    };
    const { data: sub } = supabase.auth.onAuthStateChange((event) => {
      if (event === "SIGNED_IN" || event === "TOKEN_REFRESHED") go();
    });
    supabase.auth.getSession().then(({ data }) => {
      if (data.session) go();
    });
    const t = setTimeout(() => {
      if (!done) setError("No se pudo confirmar el acceso. Solicita un nuevo enlace.");
    }, 8000);
    return () => {
      sub.subscription.unsubscribe();
      clearTimeout(t);
    };
  }, [params, router]);
  return error ? <p className="text-sm text-destructive">{error}</p> : <p className="text-sm text-muted-foreground">Confirmando tu acceso…</p>;
}
