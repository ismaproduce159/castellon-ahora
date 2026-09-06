"use client";
import Image from "next/image";
import Link from "next/link";
import { ArrowSquareOut, Bus, CrosshairSimple, NavigationArrow, X } from "@phosphor-icons/react";
import { useEffect, useMemo, useState } from "react";
import { SearchBar } from "@/components/common/search-bar";
import { vehicleSubtitle, vehicleTitle } from "@/components/transport/live-map";
import type { LiveVehicle, TransportKind } from "@/lib/schemas";
import { cn } from "@/lib/utils";
import type { MapMarker } from "./map-view";
import { MapViewLazy } from "./map-view-lazy";

export interface MapCategory {
  key: string;
  label: string;
  count: number;
}

interface LiveSnapshot { vehicles: LiveVehicle[]; updated_at: string }

const VEHICLE_ICON: Record<TransportKind, string> = { CERCANIAS: "tren", TRAM: "tram", URBANO: "bus", INTERURBANO: "bus" };

/**
 * Mapa general estilo Google: buscador de direcciones sobre el mapa, filtros por categoría, pines con icono,
 * tarjeta inferior con foto al pulsar, vehículos en directo (GTFS-RT) y «mi ubicación».
 */
export function MapExplorer({ markers, categories, focus, initialCategories }: { markers: MapMarker[]; categories: MapCategory[]; focus?: MapMarker | null; initialCategories?: string[] }) {
  const [active, setActive] = useState<Set<string>>(() => new Set(initialCategories?.length ? initialCategories : categories.map((c) => c.key)));
  const [selected, setSelected] = useState<MapMarker | null>(focus ?? null);
  const [live, setLive] = useState<LiveSnapshot | null>(null);
  const [liveOn, setLiveOn] = useState(true);
  const [focusPoint, setFocusPoint] = useState<[number, number] | null>(focus ? [focus.longitude, focus.latitude] : null);

  useEffect(() => {
    if (!liveOn) return;
    let alive = true;
    const load = async () => {
      if (document.visibilityState !== "visible") return;
      try {
        const res = await fetch("/api/transport/realtime", { cache: "no-store" });
        if (res.ok) {
          const json = (await res.json()) as LiveSnapshot;
          if (alive) setLive(json);
        }
      } catch {
        /* sin red: se conserva la última instantánea */
      }
    };
    const t0 = setTimeout(load, 0);
    const t = setInterval(load, 20_000);
    return () => {
      alive = false;
      clearTimeout(t0);
      clearInterval(t);
    };
  }, [liveOn]);

  const vehicleMarkers = useMemo<MapMarker[]>(
    () =>
      liveOn
        ? (live?.vehicles ?? []).map((v) => ({ id: v.id, latitude: v.latitude, longitude: v.longitude, title: vehicleTitle(v), subtitle: vehicleSubtitle(v) || "posición en directo", category: "vehiculo", icon: VEHICLE_ICON[v.kind], color: v.route_color ?? (v.kind === "CERCANIAS" ? "#7b2d8e" : "#1d3f5c"), scale: 1.15, href: v.route_id ? `/transporte/lineas/${encodeURIComponent(v.route_id)}` : undefined }))
        : [],
    [live, liveOn],
  );
  const visible = useMemo(() => {
    const base = markers.filter((m) => active.has(m.category ?? "otros"));
    return focus ? [focus, ...base, ...vehicleMarkers] : [...base, ...vehicleMarkers];
  }, [markers, active, vehicleMarkers, focus]);

  const toggle = (k: string) =>
    setActive((prev) => {
      const next = new Set(prev);
      if (next.has(k)) next.delete(k);
      else next.add(k);
      return next;
    });
  const select = (m: MapMarker | null) => {
    setSelected(m);
    if (m) setFocusPoint([m.longitude, m.latitude]);
  };
  const directions = selected ? `https://www.google.com/maps/dir/?api=1&destination=${selected.latitude},${selected.longitude}` : null;

  return (
    <div className="relative -mx-4 h-[calc(100dvh-9.5rem)] min-h-[480px] overflow-hidden sm:mx-0 sm:h-[calc(100dvh-8rem)] sm:rounded-3xl lg:h-[calc(100dvh-7rem)]">
      <MapViewLazy markers={visible} className="h-full rounded-none sm:rounded-3xl" fitBounds={false} refit={false} selectedId={selected?.id ?? null} onSelect={select} focus={focusPoint} bottomPadding={selected ? 180 : 0} />

      {/* Buscador y filtros superpuestos */}
      <div className="pointer-events-none absolute inset-x-0 top-0 z-10 space-y-2 p-3">
        <div className="pointer-events-auto mx-auto max-w-xl">
          <SearchBar size="md" placeholder="Buscar dirección, sitio o parada…" addressBasePath="/mapa" submitPath="/buscar" className="drop-shadow-md" />
        </div>
        <div className="pointer-events-auto -mx-3 flex gap-1.5 overflow-x-auto px-3 pb-1 scrollbar-none">
          <button type="button" onClick={() => setActive(new Set(categories.map((c) => c.key)))} className="shrink-0 rounded-full bg-card/95 px-3 py-1.5 text-xs font-medium shadow ring-1 ring-foreground/10 backdrop-blur hover:bg-card">Todo</button>
          <button type="button" onClick={() => setActive(new Set())} className="shrink-0 rounded-full bg-card/95 px-3 py-1.5 text-xs font-medium shadow ring-1 ring-foreground/10 backdrop-blur hover:bg-card">Nada</button>
          {categories.map((c) => (
            <button key={c.key} type="button" aria-pressed={active.has(c.key)} onClick={() => toggle(c.key)} className={cn("shrink-0 rounded-full px-3 py-1.5 text-xs font-medium shadow ring-1 backdrop-blur transition", active.has(c.key) ? "bg-sea text-white ring-sea" : "bg-card/95 ring-foreground/10 hover:bg-card")}>
              {c.label} <span className="opacity-70">{c.count}</span>
            </button>
          ))}
          <button type="button" aria-pressed={liveOn} onClick={() => setLiveOn((v) => !v)} className={cn("inline-flex shrink-0 items-center gap-1 rounded-full px-3 py-1.5 text-xs font-medium shadow ring-1 backdrop-blur transition", liveOn ? "bg-pine text-white ring-pine" : "bg-card/95 ring-foreground/10 hover:bg-card")}>
            <span className={cn("size-1.5 rounded-full", liveOn ? "bg-white animate-pulse" : "bg-muted-foreground")} aria-hidden /> En directo {live ? `(${live.vehicles.length})` : ""}
          </button>
        </div>
      </div>

      {/* Tarjeta inferior estilo Google */}
      {selected ? (
        <div className="absolute inset-x-0 bottom-0 z-10 p-3 sm:left-3 sm:right-auto sm:w-96">
          <div className="flex gap-3 rounded-2xl bg-card p-3 shadow-2xl ring-1 ring-foreground/10">
            {selected.image ? (
              <span className="relative size-24 shrink-0 overflow-hidden rounded-xl bg-muted"><Image src={selected.image} alt="" fill sizes="96px" className="object-cover" /></span>
            ) : (
              <span className="flex size-24 shrink-0 items-center justify-center rounded-xl bg-muted text-sea">{selected.category === "transporte" || selected.category === "vehiculo" ? <Bus size={32} weight="duotone" /> : <NavigationArrow size={32} weight="duotone" />}</span>
            )}
            <div className="min-w-0 flex-1">
              <div className="flex items-start justify-between gap-2">
                <p className="line-clamp-2 font-semibold leading-snug">{selected.title}</p>
                <button type="button" onClick={() => setSelected(null)} aria-label="Cerrar" className="shrink-0 rounded-full p-1 text-muted-foreground hover:bg-muted"><X size={16} /></button>
              </div>
              {selected.subtitle ? <p className="mt-0.5 line-clamp-2 text-xs text-muted-foreground">{selected.subtitle}</p> : null}
              <div className="mt-2 flex flex-wrap gap-1.5 text-xs">
                {selected.href ? <Link href={selected.href} className="inline-flex items-center gap-1 rounded-full bg-primary px-3 py-1.5 font-semibold text-primary-foreground">{selected.category === "transporte" ? "Próximas salidas" : "Ver ficha"}</Link> : null}
                {directions ? <a href={directions} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-1 rounded-full border border-border px-3 py-1.5 font-medium hover:bg-muted"><NavigationArrow size={14} weight="duotone" aria-hidden /> Cómo llegar <ArrowSquareOut size={12} aria-hidden /></a> : null}
                <Link href={`/cerca?lat=${selected.latitude.toFixed(6)}&lng=${selected.longitude.toFixed(6)}&q=${encodeURIComponent(selected.title)}`} className="inline-flex items-center gap-1 rounded-full border border-border px-3 py-1.5 font-medium hover:bg-muted"><CrosshairSimple size={14} weight="duotone" aria-hidden /> Qué hay cerca</Link>
              </div>
            </div>
          </div>
        </div>
      ) : (
        <p className="pointer-events-none absolute bottom-2 left-3 z-10 rounded-full bg-card/90 px-2.5 py-1 text-[11px] text-muted-foreground shadow backdrop-blur">{visible.length} puntos · pulsa un pin · tu ubicación solo se usa en tu dispositivo</p>
      )}
    </div>
  );
}
