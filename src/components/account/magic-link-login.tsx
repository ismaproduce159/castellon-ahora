"use client";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { getSupabaseBrowserClient } from "@/lib/supabase/client";

/** Traduce los errores habituales de Supabase Auth a un mensaje útil en castellano. */
export function describeAuthError(message: string): string {
  const m = message.toLowerCase();
  if (m.includes("rate limit")) return "Se ha alcanzado el límite de correos de acceso por hora. Espera unos minutos antes de pedir otro enlace (si ya te llegó uno, úsalo: sigue siendo válido).";
  if (m.includes("signups not allowed") || m.includes("user not found")) return "Este email no tiene acceso. Si crees que es un error, escribe a la administración.";
  if (m.includes("invalid email") || m.includes("validate email")) return "El email no parece válido. Revísalo e inténtalo de nuevo.";
  if (m.includes("network") || m.includes("fetch")) return "No se ha podido contactar con el servicio de acceso. Comprueba tu conexión e inténtalo de nuevo.";
  return `No se ha podido enviar el enlace (${message}). Inténtalo de nuevo en unos minutos.`;
}

/** Acceso por enlace mágico (Supabase Auth) para cuentas de usuario, negocio y administración. */
export function MagicLinkLogin({ next, logout = false, hint }: { next: string; logout?: boolean; hint?: string }) {
  const [email, setEmail] = useState("");
  const [state, setState] = useState<"idle" | "sending" | "sent" | "error">("idle");
  const [error, setError] = useState<string | null>(null);
  const router = useRouter();
  useEffect(() => {
    if (logout) getSupabaseBrowserClient()?.auth.signOut().then(() => router.replace("/"));
  }, [logout, router]);
  return (
    <form
      className="mt-4 space-y-3"
      onSubmit={async (e) => {
        e.preventDefault();
        const supabase = getSupabaseBrowserClient();
        if (!supabase) return;
        setState("sending");
        const { error: err } = await supabase.auth.signInWithOtp({ email, options: { emailRedirectTo: `${window.location.origin}/auth/callback?next=${encodeURIComponent(next)}` } });
        if (err) {
          setError(describeAuthError(err.message));
          setState("error");
        } else setState("sent");
      }}
    >
      {state === "sent" ? (
        <p className="rounded-xl bg-pine/10 p-3 text-sm text-pine">Revisa tu email: te hemos enviado un enlace de acceso.</p>
      ) : (
        <>
          <label className="block text-sm">Email<input type="email" required value={email} onChange={(e) => setEmail(e.target.value)} className="mt-1 h-10 w-full rounded-xl border border-border bg-card px-3" /></label>
          <button type="submit" disabled={state === "sending"} className="h-10 w-full rounded-full bg-primary text-sm font-semibold text-primary-foreground disabled:opacity-60">Enviar enlace de acceso</button>
          {error ? <p className="text-sm text-destructive">{error}</p> : null}
          {hint ? <p className="text-xs text-muted-foreground">{hint}</p> : null}
        </>
      )}
    </form>
  );
}
