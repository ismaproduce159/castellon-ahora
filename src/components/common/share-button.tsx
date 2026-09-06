"use client";
import { Check, ShareNetwork as Share2 } from "@phosphor-icons/react";
import { useState } from "react";
import { cn } from "@/lib/utils";

export function ShareButton({ title, text, path, className, showLabel = true }: { title: string; text?: string; path?: string; className?: string; showLabel?: boolean }) {
  const [copied, setCopied] = useState(false);
  const share = async () => {
    const url = path ? new URL(path, window.location.origin).toString() : window.location.href;
    try {
      if (navigator.share) {
        await navigator.share({ title, text, url });
        return;
      }
      await navigator.clipboard.writeText(url);
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    } catch {
      /* usuario canceló */
    }
  };
  return (
    <button
      type="button"
      onClick={share}
      aria-label="Compartir"
      className={cn("inline-flex h-9 items-center gap-1.5 rounded-full border border-border bg-background/90 px-3 text-sm font-medium backdrop-blur transition-colors hover:bg-muted", className)}
    >
      {copied ? <Check className="size-4 text-pine" aria-hidden /> : <Share2 className="size-4" aria-hidden />}
      {showLabel ? <span>{copied ? "Enlace copiado" : "Compartir"}</span> : null}
    </button>
  );
}
