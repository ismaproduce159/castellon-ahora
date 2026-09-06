"use client";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { getSupabaseBrowserClient } from "@/lib/supabase/client";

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
          setError(err.message);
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
