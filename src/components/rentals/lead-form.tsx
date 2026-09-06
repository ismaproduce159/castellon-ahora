"use client";
import { CircleNotch as Loader2, PaperPlaneTilt as Send } from "@phosphor-icons/react";
import { useState } from "react";
import { Captcha, captchaToken } from "@/components/common/captcha";

/** Solicitud de contacto: se envía únicamente al anunciante autorizado. */
export function LeadForm({ listingId }: { listingId: string }) {
  const [state, setState] = useState<"idle" | "loading" | "done" | "error">("idle");
  const [error, setError] = useState<string | null>(null);
  if (state === "done") {
    return <p className="mt-4 rounded-xl bg-pine/10 p-3 text-sm text-pine">Solicitud enviada. El anunciante recibirá tus datos y te contactará por el medio que has indicado.</p>;
  }
  return (
    <form
      className="mt-4 space-y-2"
      onSubmit={async (e) => {
        e.preventDefault();
        setState("loading");
        setError(null);
        const fd = new FormData(e.currentTarget);
        const utm = new URLSearchParams(window.location.search);
        const payload = {
          rental_listing_id: listingId,
          name: fd.get("name"),
          email: fd.get("email") || null,
          phone: fd.get("phone") || null,
          message: fd.get("message"),
          preferred_contact: fd.get("preferred_contact"),
          website: fd.get("website") || undefined,
          captcha_token: captchaToken(fd),
          utm_source: utm.get("utm_source"),
          utm_medium: utm.get("utm_medium"),
          utm_campaign: utm.get("utm_campaign"),
        };
        const res = await fetch("/api/rentals/leads", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(payload) });
        const data = (await res.json()) as { ok?: boolean; error?: string };
        if (res.ok && data.ok) setState("done");
        else {
          setError(data.error ?? "No se pudo enviar la solicitud");
          setState("error");
        }
      }}
    >
      <p className="text-sm font-semibold">Enviar solicitud</p>
      <input name="name" required minLength={2} maxLength={80} placeholder="Tu nombre" className="h-10 w-full rounded-xl border border-border bg-background px-3 text-sm" />
      <div className="grid grid-cols-2 gap-2">
        <input name="email" type="email" placeholder="Email" className="h-10 w-full rounded-xl border border-border bg-background px-3 text-sm" />
        <input name="phone" type="tel" placeholder="Teléfono" className="h-10 w-full rounded-xl border border-border bg-background px-3 text-sm" />
      </div>
      <textarea name="message" required minLength={5} maxLength={2000} rows={3} defaultValue="Hola, me interesa este anuncio. ¿Sigue disponible?" className="w-full rounded-xl border border-border bg-background px-3 py-2 text-sm" />
      <select name="preferred_contact" defaultValue="EMAIL" className="h-10 w-full rounded-xl border border-border bg-background px-3 text-sm" aria-label="Medio de contacto preferido">
        <option value="EMAIL">Prefiero email</option>
        <option value="PHONE">Prefiero llamada</option>
        <option value="WHATSAPP">Prefiero WhatsApp</option>
      </select>
      <input type="text" name="website" tabIndex={-1} autoComplete="off" className="hidden" aria-hidden="true" />
      <Captcha className="my-1" />
      <button type="submit" disabled={state === "loading"} className="inline-flex h-11 w-full items-center justify-center gap-2 rounded-full bg-primary text-sm font-semibold text-primary-foreground disabled:opacity-60">
        {state === "loading" ? <Loader2 className="size-4 animate-spin" aria-hidden /> : <Send className="size-4" aria-hidden />} Enviar solicitud
      </button>
      {error ? <p className="text-sm text-destructive">{error}</p> : null}
      <p className="text-[11px] text-muted-foreground">Tus datos se envían solo al anunciante de este inmueble. Consulta la <a href="/privacidad" className="underline">política de privacidad</a>.</p>
    </form>
  );
}
