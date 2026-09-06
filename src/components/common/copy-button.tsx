"use client";
import { Check, Copy } from "@phosphor-icons/react";
import { useState } from "react";
import { cn } from "@/lib/utils";

/** Copia un texto al portapapeles con confirmación visual (sin dependencias). */
export function CopyButton({ text, label = "Copiar", className }: { text: string; label?: string; className?: string }) {
  const [copied, setCopied] = useState(false);
  return (
    <button
      type="button"
      onClick={async () => {
        try {
          await navigator.clipboard.writeText(text);
          setCopied(true);
          setTimeout(() => setCopied(false), 1800);
        } catch {
          window.prompt("Copia el texto:", text);
        }
      }}
      className={cn("inline-flex h-8 items-center gap-1.5 rounded-full border border-border bg-card px-3 text-xs font-medium transition hover:bg-muted", copied && "border-pine text-pine", className)}
    >
      {copied ? <Check className="size-3.5" aria-hidden /> : <Copy className="size-3.5" aria-hidden />} {copied ? "Copiado" : label}
    </button>
  );
}
