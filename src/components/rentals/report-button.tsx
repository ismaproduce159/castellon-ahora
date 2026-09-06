"use client";
import { Flag, X } from "@phosphor-icons/react";
import { useState } from "react";
import { Captcha, captchaToken } from "@/components/common/captcha";
import { REPORT_REASON_LABELS } from "@/lib/schemas";

export function ReportButton({ listingId }: { listingId: string }) {
  const [open, setOpen] = useState(false);
  const [done, setDone] = useState(false);
  const [error, setError] = useState<string | null>(null);
  return (
    <>
      <button type="button" onClick={() => setOpen(true)} className="inline-flex items-center gap-1 text-xs text-muted-foreground hover:text-destructive hover:underline"><Flag className="size-3.5" aria-hidden /> Reportar anuncio</button>
      {open ? (
        <div className="fixed inset-0 z-50 flex items-end justify-center bg-black/40 sm:items-center" role="dialog" aria-modal="true" aria-label="Reportar anuncio" onClick={() => setOpen(false)}>
          <form
            onClick={(e) => e.stopPropagation()}
            onSubmit={async (e) => {
              e.preventDefault();
              const fd = new FormData(e.currentTarget);
              const res = await fetch("/api/rentals/reports", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ rental_listing_id: listingId, reason: fd.get("reason"), details: fd.get("details") || null, reporter_email: fd.get("reporter_email") || null, website: fd.get("website") || undefined, captcha_token: captchaToken(fd) }) });
              const data = (await res.json()) as { ok?: boolean; error?: string };
              if (res.ok && data.ok) setDone(true);
              else setError(data.error ?? "No se pudo enviar el reporte");
            }}
            className="w-full rounded-t-3xl bg-background p-5 shadow-2xl sm:max-w-md sm:rounded-3xl"
          >
            <div className="mb-3 flex items-center justify-between">
              <h2 className="text-lg font-semibold">Reportar anuncio</h2>
              <button type="button" onClick={() => setOpen(false)} aria-label="Cerrar" className="inline-flex size-8 items-center justify-center rounded-full hover:bg-muted"><X className="size-4" aria-hidden /></button>
            </div>
            {done ? (
              <p className="rounded-xl bg-pine/10 p-3 text-sm text-pine">Gracias. Revisaremos el anuncio lo antes posible.</p>
            ) : (
              <div className="space-y-2">
                <select name="reason" required className="h-10 w-full rounded-xl border border-border bg-card px-3 text-sm">
                  {Object.entries(REPORT_REASON_LABELS).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
                </select>
                <textarea name="details" maxLength={1000} rows={3} placeholder="Cuéntanos qué ocurre (opcional)" className="w-full rounded-xl border border-border bg-card px-3 py-2 text-sm" />
                <input name="reporter_email" type="email" placeholder="Tu email (opcional, por si necesitamos aclaraciones)" className="h-10 w-full rounded-xl border border-border bg-card px-3 text-sm" />
                <input type="text" name="website" tabIndex={-1} autoComplete="off" className="hidden" aria-hidden="true" />
                <Captcha />
                {error ? <p className="text-sm text-destructive">{error}</p> : null}
                <button type="submit" className="inline-flex h-11 w-full items-center justify-center rounded-full bg-destructive text-sm font-semibold text-white">Enviar reporte</button>
              </div>
            )}
          </form>
        </div>
      ) : null}
    </>
  );
}
