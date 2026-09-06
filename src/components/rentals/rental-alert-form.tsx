"use client";
import { Bell, CircleNotch as Loader2 } from "@phosphor-icons/react";
import { useSearchParams } from "next/navigation";
import { useState } from "react";
import { Captcha, captchaToken } from "@/components/common/captcha";

/** «Avísame cuando aparezca algo así»: guarda los filtros actuales con un email. */
export function RentalAlertForm() {
  const params = useSearchParams();
  const [state, setState] = useState<"idle" | "loading" | "done" | "error">("idle");
  const [error, setError] = useState<string | null>(null);
  if (state === "done") return <p className="rounded-2xl bg-pine/10 p-4 text-sm text-pine">Alerta guardada. Te avisaremos cuando publiquemos anuncios que encajen.</p>;
  return (
    <form
      className="flex flex-col gap-2 rounded-2xl bg-card p-4 ring-1 ring-foreground/[0.07] shadow-sm sm:flex-row sm:items-center"
      onSubmit={async (e) => {
        e.preventDefault();
        setState("loading");
        const fd = new FormData(e.currentTarget);
        const res = await fetch("/api/rentals/alerts", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ email: fd.get("email"), zone_slug: params.get("zone") || null, max_price: params.get("max_price") || null, min_bedrooms: params.get("bedrooms") || null, property_type: params.get("property_type") || null, website: fd.get("website") || undefined, captcha_token: captchaToken(fd) }) });
        const data = (await res.json()) as { ok?: boolean; error?: string };
        if (res.ok && data.ok) setState("done");
        else { setError(data.error ?? "No se pudo guardar la alerta"); setState("error"); }
      }}
    >
      <div className="flex items-center gap-2 text-sm"><Bell className="size-4 text-sun-ink" aria-hidden /> <span className="font-medium">Avísame cuando aparezca algo así</span></div>
      <input type="email" name="email" required placeholder="tu@email.com" className="h-10 flex-1 rounded-full border border-border bg-background px-4 text-sm" />
      <input type="text" name="website" tabIndex={-1} autoComplete="off" className="hidden" aria-hidden="true" />
      <Captcha />
      <button type="submit" disabled={state === "loading"} className="inline-flex h-10 items-center justify-center gap-1.5 rounded-full bg-primary px-4 text-sm font-semibold text-primary-foreground disabled:opacity-60">{state === "loading" ? <Loader2 className="size-4 animate-spin" aria-hidden /> : null} Crear alerta</button>
      {error ? <p className="text-sm text-destructive">{error}</p> : null}
    </form>
  );
}
