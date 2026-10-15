"use client";
import { Check, LinkSimple, ShareNetwork as Share2, WhatsappLogo } from "@phosphor-icons/react";
import { useEffect, useRef, useState } from "react";
import { isNativeApp } from "@/lib/native";
import { cn } from "@/lib/utils";

/**
 * Compartir: en móvil abre la hoja nativa (WhatsApp incluido); en escritorio, un pequeño menú
 * con WhatsApp Web y «Copiar enlace». Sin JavaScript no se muestra nada que no funcione.
 */
export function ShareButton({ title, text, path, className, showLabel = true }: { title: string; text?: string; path?: string; className?: string; showLabel?: boolean }) {
  const [copied, setCopied] = useState(false);
  const [open, setOpen] = useState(false);
  const boxRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;
    const onDoc = (e: MouseEvent) => {
      if (boxRef.current && !boxRef.current.contains(e.target as Node)) setOpen(false);
    };
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false);
    document.addEventListener("mousedown", onDoc);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("mousedown", onDoc);
      document.removeEventListener("keydown", onKey);
    };
  }, [open]);

  const currentUrl = () => (path ? new URL(path, window.location.origin).toString() : window.location.href);
  const copy = async () => {
    try {
      await navigator.clipboard.writeText(currentUrl());
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    } catch {
      /* portapapeles no disponible */
    }
    setOpen(false);
  };
  const whatsapp = () => {
    const msg = `${title}${text ? ` — ${text}` : ""} ${currentUrl()}`;
    window.open(`https://wa.me/?text=${encodeURIComponent(msg)}`, "_blank", "noopener,noreferrer");
    setOpen(false);
  };
  const share = async () => {
    if (isNativeApp()) {
      // Hoja de compartir nativa (WhatsApp, Telegram, Instagram…) en Android e iOS
      try {
        const { Share } = await import("@capacitor/share");
        await Share.share({ title, text, url: currentUrl(), dialogTitle: "Compartir" });
      } catch {
        /* usuario canceló */
      }
      return;
    }
    if (navigator.share) {
      try {
        await navigator.share({ title, text, url: currentUrl() });
      } catch {
        /* usuario canceló */
      }
      return;
    }
    setOpen((v) => !v);
  };

  return (
    <div ref={boxRef} className="relative inline-block">
      <button
        type="button"
        onClick={share}
        aria-label="Compartir"
        aria-expanded={open || undefined}
        aria-haspopup="menu"
        className={cn("inline-flex h-9 items-center gap-1.5 rounded-full border border-border bg-background/90 px-3 text-sm font-medium backdrop-blur transition-colors hover:bg-muted", className)}
      >
        {copied ? <Check className="size-4 text-pine" aria-hidden /> : <Share2 className="size-4" aria-hidden />}
        {showLabel ? <span>{copied ? "Enlace copiado" : "Compartir"}</span> : null}
      </button>
      {open ? (
        <div role="menu" className="absolute left-0 z-30 mt-1.5 w-48 overflow-hidden rounded-xl border border-border bg-card p-1 text-sm shadow-lg">
          <button type="button" role="menuitem" onClick={whatsapp} className="flex w-full items-center gap-2 rounded-lg px-3 py-2 text-left hover:bg-muted">
            <WhatsappLogo className="size-4 text-pine" weight="fill" aria-hidden /> WhatsApp
          </button>
          <button type="button" role="menuitem" onClick={copy} className="flex w-full items-center gap-2 rounded-lg px-3 py-2 text-left hover:bg-muted">
            <LinkSimple className="size-4" aria-hidden /> Copiar enlace
          </button>
        </div>
      ) : null}
    </div>
  );
}
