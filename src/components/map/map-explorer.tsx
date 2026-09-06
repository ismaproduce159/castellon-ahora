"use client";
import { useMemo, useState } from "react";
import type { MapMarker } from "./map-view";
import { MapViewLazy } from "./map-view-lazy";
import { cn } from "@/lib/utils";

export interface MapCategory {
  key: string;
  label: string;
  count: number;
}

/** Mapa general con filtros por categoría (cliente) y clustering. */
export function MapExplorer({ markers, categories }: { markers: MapMarker[]; categories: MapCategory[] }) {
  const [active, setActive] = useState<Set<string>>(() => new Set(categories.map((c) => c.key)));
  const visible = useMemo(() => markers.filter((m) => active.has(m.category ?? "otros")), [markers, active]);
  const toggle = (k: string) =>
    setActive((prev) => {
      const next = new Set(prev);
      if (next.has(k)) next.delete(k);
      else next.add(k);
      return next;
    });
  return (
    <div className="space-y-3">
      <div className="-mx-4 flex gap-2 overflow-x-auto px-4 pb-1 scrollbar-none sm:mx-0 sm:flex-wrap sm:px-0">
        <button type="button" onClick={() => setActive(new Set(categories.map((c) => c.key)))} className="shrink-0 rounded-full bg-muted px-3 py-1 text-xs font-medium hover:bg-muted/70">Todo</button>
        <button type="button" onClick={() => setActive(new Set())} className="shrink-0 rounded-full bg-muted px-3 py-1 text-xs font-medium hover:bg-muted/70">Nada</button>
        {categories.map((c) => (
          <button key={c.key} type="button" aria-pressed={active.has(c.key)} onClick={() => toggle(c.key)} className={cn("shrink-0 rounded-full border px-3 py-1 text-xs font-medium transition", active.has(c.key) ? "border-sea bg-sea text-white" : "border-border bg-card hover:bg-muted")}>
            {c.label} <span className="opacity-70">{c.count}</span>
          </button>
        ))}
      </div>
      <MapViewLazy markers={visible} className="h-[68vh] min-h-[420px]" fitBounds={false} />
      <p className="text-xs text-muted-foreground">{visible.length} elementos en el mapa. Pulsa un punto para ver la ficha. Tu ubicación solo se usa en tu dispositivo, con tu permiso.</p>
    </div>
  );
}
