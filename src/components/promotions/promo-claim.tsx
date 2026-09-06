"use client";
import { Check, Copy, ArrowSquareOut as ExternalLink, CircleNotch as Loader2, QrCode, Ticket } from "@phosphor-icons/react";
import { useEffect, useState } from "react";
import { formatDate } from "@/lib/time";

interface ClaimResponse {
  code: string;
  token: string;
  verify_url: string;
  created_at: string;
  error?: string;
}

/** Flujo "Obtener promoción" → código + QR + condiciones. El token es no predecible. */
export function PromoClaim({ promotionId, offer, businessName, endAt, conditions, methods, redirectUrl }: { promotionId: string; offer: string; businessName: string; endAt: string | null; conditions: string | null; methods: string[]; redirectUrl: string | null }) {
  const [state, setState] = useState<"idle" | "loading" | "done" | "error">("idle");
  const [claim, setClaim] = useState<ClaimResponse | null>(null);
  const [qr, setQr] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!claim) return;
    let cancelled = false;
    import("qrcode").then(async (QR) => {
      const url = await QR.toDataURL(claim.verify_url, { margin: 1, width: 240, color: { dark: "#1d3f5c", light: "#ffffff" } });
      if (!cancelled) setQr(url);
    });
    return () => {
      cancelled = true;
    };
  }, [claim]);

  const obtain = async () => {
    setState("loading");
    setError(null);
    try {
      const res = await fetch(`/api/promotions/${encodeURIComponent(promotionId)}/claim`, { method: "POST" });
      const data = (await res.json()) as ClaimResponse;
      if (!res.ok || data.error) throw new Error(data.error ?? "No se pudo obtener la promoción");
      setClaim(data);
      setState("done");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Error inesperado");
      setState("error");
    }
  };

  return (
    <div className="rounded-2xl bg-card p-4 ring-1 ring-foreground/[0.07] shadow-sm">
      {state !== "done" ? (
        <>
          <p className="text-sm text-muted-foreground">Genera tu código personal para <strong className="text-foreground">{offer}</strong> en {businessName}.</p>
          <button type="button" onClick={obtain} disabled={state === "loading"} className="mt-3 inline-flex h-11 w-full items-center justify-center gap-2 rounded-full gradient-sun text-sm font-semibold text-white shadow-md disabled:opacity-60">
            {state === "loading" ? <Loader2 className="size-4 animate-spin" aria-hidden /> : <Ticket className="size-4" aria-hidden />} Obtener promoción
          </button>
          {error ? <p className="mt-2 text-sm text-destructive">{error}</p> : null}
          <p className="mt-2 text-[11px] text-muted-foreground">No pedimos datos personales. Se guarda un identificador anónimo de sesión para limitar los canjes.</p>
        </>
      ) : claim ? (
        <div className="text-center">
          <p className="text-xs font-semibold tracking-widest text-sun-ink uppercase">Tu promoción</p>
          <p className="mt-1 text-lg font-semibold">{offer}</p>
          {methods.includes("CODE") || methods.includes("SHOW_SCREEN") ? (
            <div className="mt-3 flex items-center justify-center gap-2">
              <code className="rounded-xl bg-muted px-4 py-2 text-2xl font-bold tracking-widest">{claim.code}</code>
              <button type="button" aria-label="Copiar código" onClick={() => navigator.clipboard.writeText(claim.code).then(() => { setCopied(true); setTimeout(() => setCopied(false), 1500); })} className="inline-flex size-10 items-center justify-center rounded-full border border-border hover:bg-muted">
                {copied ? <Check className="size-4 text-pine" aria-hidden /> : <Copy className="size-4" aria-hidden />}
              </button>
            </div>
          ) : null}
          {methods.includes("QR") ? (
            <div className="mt-3 flex flex-col items-center">
              {qr ? // eslint-disable-next-line @next/next/no-img-element
              <img src={qr} alt="Código QR de la promoción" width={180} height={180} className="rounded-xl" /> : <div className="flex size-44 items-center justify-center rounded-xl bg-muted"><QrCode className="size-8 text-muted-foreground" aria-hidden /></div>}
              <p className="mt-1 text-[11px] text-muted-foreground">El negocio puede escanearlo para verificar que es válido.</p>
            </div>
          ) : null}
          {methods.includes("LINK") && redirectUrl ? (
            <a href={redirectUrl} target="_blank" rel="noopener noreferrer nofollow" className="mt-3 inline-flex h-10 items-center justify-center gap-1.5 rounded-full bg-primary px-4 text-sm font-semibold text-primary-foreground">Usar en la web del negocio <ExternalLink className="size-4" aria-hidden /></a>
          ) : null}
          <div className="mt-4 rounded-xl bg-muted/60 p-3 text-left text-xs text-muted-foreground">
            <p><strong className="text-foreground">Cómo usarla:</strong> muestra este código o el QR al pedir. {endAt ? `Válida hasta el ${formatDate(endAt, "es", { day: "numeric", month: "long", year: "numeric" })}.` : ""}</p>
            {conditions ? <p className="mt-1">{conditions}</p> : null}
          </div>
        </div>
      ) : null}
    </div>
  );
}
