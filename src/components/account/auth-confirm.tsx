"use client";
import { useRouter, useSearchParams } from "next/navigation";
import { useEffect, useState } from "react";
import { getSupabaseBrowserClient } from "@/lib/supabase/client";

/** Motivo legible de los errores que Supabase devuelve en el fragmento del enlace (`#error_code=…`). */
function describeHashError(hash: string): string | null {
  const params = new URLSearchParams(hash.replace(/^#/, ""));
  const code = params.get("error_code");
  const description = params.get("error_description");
  if (!code && !description) return null;
  if (code === "otp_expired") return "El enlace ha caducado o ya se ha usado (algunos correos lo abren automáticamente al escanearlo). Solicita uno nuevo y ábrelo con un solo clic.";
  if (code === "access_denied") return `Acceso denegado por Supabase${description ? `: ${description.replace(/\+/g, " ")}` : ""}.`;
  return `Supabase devolvió un error${description ? `: ${description.replace(/\+/g, " ")}` : ` (${code})`}.`;
}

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
    const hashError = describeHashError(window.location.hash);
    if (hashError) {
      queueMicrotask(() => setError(hashError));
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
      if (!done) setError("No se pudo confirmar el acceso. Solicita un nuevo enlace desde este mismo navegador y ábrelo aquí: el enlace solo vale en el navegador desde el que se pidió.");
    }, 8000);
    return () => {
      sub.subscription.unsubscribe();
      clearTimeout(t);
    };
  }, [params, router]);
  return error ? <p className="text-sm text-destructive">{error}</p> : <p className="text-sm text-muted-foreground">Confirmando tu acceso…</p>;
}
