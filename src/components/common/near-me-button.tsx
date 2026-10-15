"use client";
import { Crosshair as LocateFixed, CircleNotch as Loader2 } from "@phosphor-icons/react";
import { useRouter, useSearchParams } from "next/navigation";
import { useState } from "react";
import { cn } from "@/lib/utils";

/** Marcador del mismo tamaño que el botón, para el fallback de Suspense (evita saltos de layout al hidratar). */
export function NearMePlaceholder({ label = "Cerca de mí", className }: { label?: string; className?: string }) {
  return (
    <span aria-hidden className={cn("inline-flex h-9 items-center gap-1.5 rounded-full border border-border bg-card px-3 text-sm font-medium opacity-70", className)}>
      <LocateFixed className="size-4" aria-hidden /> {label}
    </span>
  );
}

/**
 * "Cerca de mí": pide geolocalización con consentimiento explícito del navegador y
 * añade lat/lng a la URL (no se almacena la ubicación en servidor).
 * Con `onLocate`, entrega las coordenadas al componente padre en lugar de navegar.
 */
export function NearMeButton({ basePath, className, label = "Cerca de mí", onLocate }: { basePath: string; className?: string; label?: string; onLocate?: (pos: { latitude: number; longitude: number }) => void }) {
  const router = useRouter();
  const params = useSearchParams();
  const [state, setState] = useState<"idle" | "loading" | "denied">("idle");
  const active = params.has("lat");
  return (
    <button
      type="button"
      disabled={state === "loading"}
      onClick={() => {
        if (active && !onLocate) {
          const next = new URLSearchParams(params.toString());
          next.delete("lat");
          next.delete("lng");
          router.push(`${basePath}?${next.toString()}`);
          return;
        }
        if (!navigator.geolocation) return setState("denied");
        setState("loading");
        navigator.geolocation.getCurrentPosition(
          (pos) => {
            setState("idle");
            if (onLocate) return onLocate({ latitude: pos.coords.latitude, longitude: pos.coords.longitude });
            const next = new URLSearchParams(params.toString());
            next.set("lat", pos.coords.latitude.toFixed(5));
            next.set("lng", pos.coords.longitude.toFixed(5));
            router.push(`${basePath}?${next.toString()}`);
          },
          () => setState("denied"),
          { enableHighAccuracy: false, timeout: 8000, maximumAge: 60000 },
        );
      }}
      className={cn("inline-flex h-9 items-center gap-1.5 rounded-full border px-3 text-sm font-medium transition", active && !onLocate ? "border-sea bg-sea/10 text-sea" : "border-border bg-card hover:bg-muted", className)}
    >
      {state === "loading" ? <Loader2 className="size-4 animate-spin" aria-hidden /> : <LocateFixed className="size-4" aria-hidden />}
      {state === "denied" ? "Ubicación no disponible" : active && !onLocate ? "Quitar ubicación" : label}
    </button>
  );
}
