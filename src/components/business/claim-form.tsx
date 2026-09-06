"use client";
import Link from "next/link";
import { CircleNotch as Loader2 } from "@phosphor-icons/react";
import { useState } from "react";
import { Captcha, captchaToken } from "@/components/common/captcha";

export function ClaimForm({ placeSlug, placeName }: { placeSlug: string | null; placeName: string | null }) {
  const [state, setState] = useState<"idle" | "loading" | "done" | "error">("idle");
  const [error, setError] = useState<string | null>(null);
  const input = "mt-1 h-10 w-full rounded-xl border border-border bg-background px-3";
  if (state === "done") return <p className="rounded-xl bg-pine/10 p-4 text-sm text-pine">Solicitud recibida. Verificaremos los datos (llamada o email al negocio) y te avisaremos cuando esté aprobada.</p>;
  return (
    <form
      className="mt-4 grid gap-3 sm:grid-cols-2"
      onSubmit={async (e) => {
        e.preventDefault();
        setState("loading");
        const fd = new FormData(e.currentTarget);
        const res = await fetch("/api/business/claims", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ business_name: fd.get("business"), place_slug: placeSlug, requester_name: fd.get("name"), requester_email: fd.get("email"), requester_phone: fd.get("phone") || null, message: fd.get("message") || null, website: fd.get("website") || undefined, captcha_token: captchaToken(fd) }) });
        const data = (await res.json()) as { ok?: boolean; error?: string };
        if (res.ok && data.ok) setState("done");
        else { setError(data.error ?? "No se pudo enviar la solicitud"); setState("error"); }
      }}
    >
      <label className="text-sm">Negocio<input required name="business" defaultValue={placeName ?? ""} className={input} /></label>
      <label className="text-sm">Persona de contacto<input required name="name" className={input} /></label>
      <label className="text-sm">Email<input required type="email" name="email" className={input} /></label>
      <label className="text-sm">Teléfono<input type="tel" name="phone" className={input} /></label>
      <label className="text-sm sm:col-span-2">Mensaje (opcional)<textarea name="message" rows={2} maxLength={1000} className="mt-1 w-full rounded-xl border border-border bg-background px-3 py-2" /></label>
      <input type="text" name="website" tabIndex={-1} autoComplete="off" className="hidden" aria-hidden="true" />
      <div className="sm:col-span-2"><Captcha /></div>
      <div className="flex flex-wrap items-center gap-3 sm:col-span-2">
        <button type="submit" disabled={state === "loading"} className="inline-flex h-10 items-center gap-2 rounded-full bg-primary px-5 text-sm font-semibold text-primary-foreground disabled:opacity-60">{state === "loading" ? <Loader2 className="size-4 animate-spin" aria-hidden /> : null} Enviar solicitud</button>
        <Link href="/business-dashboard" className="text-sm font-medium text-sea underline">Ya tengo cuenta</Link>
        {error ? <p className="text-sm text-destructive">{error}</p> : null}
      </div>
    </form>
  );
}
