"use client";
import { useEffect, useMemo, useState } from "react";
import { MapViewLazy } from "@/components/map/map-view-lazy";
import type { MapMarker } from "@/components/map/map-view";
import type { LiveVehicle, TransportKind } from "@/lib/schemas";
import { TRANSPORT_KIND_LABELS } from "@/lib/schemas";
import { cn } from "@/lib/utils";

interface Snapshot { vehicles: LiveVehicle[]; feeds: Array<{ feed_id: string; kind: TransportKind; attribution: string; vehicles: number; feed_timestamp: string | null; error: string | null }>; updated_at: string }

const STATUS: Record<string, string> = { INCOMING_AT: "llegando a", STOPPED_AT: "parado en", IN_TRANSIT_TO: "en ruta hacia" };

function destination(v: LiveVehicle): string | null {
  if (v.headsign) return v.headsign;
  if (!v.route_long_name) return null;
  const parts = v.route_long_name.split(/\s+[-–]\s*|\s*[-–]\s+/).map((x) => x.trim()).filter(Boolean);
  return parts.length > 1 ? parts[parts.length - 1] : v.route_long_name;
}

export function vehicleTitle(v: LiveVehicle): string {
  const dest = destination(v);
  return `${v.route_short_name ?? TRANSPORT_KIND_LABELS[v.kind]}${dest ? ` → ${dest}` : ""}`;
}

export function vehicleSubtitle(v: LiveVehicle): string {
  const parts: string[] = [];
  if (v.status && v.stop_name) parts.push(`${STATUS[v.status]} ${v.stop_name}`);
  if (v.delay_seconds !== null) {
    const m = Math.round(v.delay_seconds / 60);
    parts.push(m <= 0 ? "puntual" : `+${m} min`);
  }
  if (v.speed_kmh) parts.push(`${v.speed_kmh} km/h`);
  return parts.join(" · ");
}

/**
 * Mapa en directo: vehículos publicados por el operador (GTFS-RT) sobre las paradas.
 * Refresco cada 20 s; se pausa cuando la pestaña no está visible.
 */
export function LiveTransportMap({ kind, stops = [], line, className, refreshMs = 20_000, initial }: { kind?: TransportKind; stops?: MapMarker[]; line?: Array<[number, number]>; className?: string; refreshMs?: number; initial?: Snapshot }) {
  const [snap, setSnap] = useState<Snapshot | null>(initial ?? null);
  const [clock, setClock] = useState<number | null>(null);
  useEffect(() => {
    let alive = true;
    const load = async () => {
      if (document.visibilityState !== "visible") return;
      try {
        const res = await fetch(`/api/transport/realtime${kind ? `?kind=${kind}` : ""}`, { cache: "no-store" });
        if (!res.ok) return;
        const json = (await res.json()) as Snapshot;
        if (alive) {
          setSnap(json);
          setClock(Date.now());
        }
      } catch {
        /* se conserva la última instantánea */
      }
    };
    const t0 = setTimeout(load, 0);
    const t = setInterval(load, refreshMs);
    const t2 = setInterval(() => setClock(Date.now()), 5000);
    document.addEventListener("visibilitychange", load);
    return () => {
      alive = false;
      clearTimeout(t0);
      clearInterval(t);
      clearInterval(t2);
      document.removeEventListener("visibilitychange", load);
    };
  }, [kind, refreshMs]);

  const markers = useMemo<MapMarker[]>(() => {
    const vehicles: MapMarker[] = (snap?.vehicles ?? []).map((v) => ({ id: v.id, latitude: v.latitude, longitude: v.longitude, title: vehicleTitle(v), subtitle: vehicleSubtitle(v), category: "vehiculo", icon: v.kind === "CERCANIAS" ? "tren" : v.kind === "TRAM" ? "tram" : "bus", scale: 1.15, color: v.route_color ?? (v.kind === "CERCANIAS" ? "#7b2d8e" : v.kind === "TRAM" ? "#c0392b" : "#1d3f5c"), href: v.route_id ? `/transporte/lineas/${encodeURIComponent(v.route_id)}` : undefined }));
    return [...stops, ...vehicles];
  }, [snap, stops]);

  const ageS = snap && clock ? Math.max(0, Math.round((clock - new Date(snap.updated_at).getTime()) / 1000)) : null;
  const live = snap?.feeds.some((f) => !f.error) ?? false;
  return (
    <div className={cn("space-y-2", className)}>
      <MapViewLazy className="h-[360px] sm:h-[440px]" cluster={false} markers={markers} line={line} showUserLocation fitBounds={markers.length > 0} refit={false} />
      <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-muted-foreground">
        <span className={cn("inline-flex items-center gap-1.5 rounded-full px-2 py-0.5 font-medium", live ? "bg-pine/15 text-pine" : "bg-muted")}>
          <span className={cn("size-1.5 rounded-full", live ? "bg-pine animate-pulse" : "bg-muted-foreground/50")} aria-hidden />
          {snap ? `${snap.vehicles.length} ${snap.vehicles.length === 1 ? "vehículo" : "vehículos"} en circulación` : "Cargando tiempo real…"}
        </span>
        {snap ? <span>{snap.feeds.map((f) => f.attribution).join(" · ")}{ageS !== null ? ` · hace ${ageS} s` : ""}</span> : null}
      </div>
      {snap?.vehicles.length ? (
        <ul className="grid gap-1.5 sm:grid-cols-2">
          {snap.vehicles.slice(0, 12).map((v) => (
            <li key={v.id} className="flex items-center gap-2 rounded-xl bg-card px-3 py-2 text-sm ring-1 ring-foreground/[0.07] shadow-sm">
              <span className="inline-flex h-6 min-w-8 items-center justify-center rounded-md px-1.5 text-xs font-bold text-white" style={{ backgroundColor: v.route_color ?? "#7b2d8e" }}>{v.route_short_name ?? "•"}</span>
              <span className="min-w-0 flex-1">
                <span className="block truncate font-medium">→ {destination(v) ?? TRANSPORT_KIND_LABELS[v.kind]}</span>
                <span className="block truncate text-xs text-muted-foreground">{vehicleSubtitle(v) || "posición recibida"}</span>
              </span>
            </li>
          ))}
        </ul>
      ) : null}
    </div>
  );
}
