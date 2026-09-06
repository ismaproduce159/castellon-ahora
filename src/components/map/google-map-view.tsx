"use client";
import { useEffect, useRef } from "react";
import { CITY } from "@/lib/config";
import { cn } from "@/lib/utils";
import { MARKER_ICON_PATHS } from "./marker-icons.generated";
import { markerStyle } from "./marker-icons";
import type { MapMarker, MapViewProps } from "./map-view";

/* Tipado mínimo de la API de Google Maps (sin dependencia de tipos externa). */
interface GLatLng {
  lat: number;
  lng: number;
}
interface GMap {
  setCenter(c: GLatLng): void;
  setZoom(z: number): void;
  getZoom(): number | undefined;
  fitBounds(
    b: GBounds,
    p?: number | { top: number; bottom: number; left: number; right: number },
  ): void;
  panTo(c: GLatLng): void;
  addListener(ev: string, fn: (e?: unknown) => void): void;
}
interface GBounds {
  extend(c: GLatLng): GBounds;
}
interface GMarker {
  setMap(m: GMap | null): void;
  addListener(ev: string, fn: () => void): void;
  setIcon(i: unknown): void;
}
interface GPolyline {
  setMap(m: GMap | null): void;
}
interface GoogleMapsNs {
  maps: {
    Map: new (el: HTMLElement, opts: Record<string, unknown>) => GMap;
    Marker: new (opts: Record<string, unknown>) => GMarker;
    Polyline: new (opts: Record<string, unknown>) => GPolyline;
    LatLngBounds: new () => GBounds;
    Size: new (w: number, h: number) => unknown;
    Point: new (x: number, y: number) => unknown;
  };
}
declare global {
  interface Window {
    google?: GoogleMapsNs;
    __gmapsLoading?: Promise<GoogleMapsNs>;
  }
}

function loadGoogleMaps(apiKey: string): Promise<GoogleMapsNs> {
  if (window.google?.maps) return Promise.resolve(window.google);
  if (window.__gmapsLoading) return window.__gmapsLoading;
  window.__gmapsLoading = new Promise((resolve, reject) => {
    const s = document.createElement("script");
    s.src = `https://maps.googleapis.com/maps/api/js?key=${encodeURIComponent(apiKey)}&v=weekly&language=es&region=ES&loading=async`;
    s.async = true;
    s.onload = () =>
      window.google?.maps
        ? resolve(window.google)
        : reject(new Error("Google Maps no disponible"));
    s.onerror = () => reject(new Error("No se pudo cargar Google Maps"));
    document.head.appendChild(s);
  });
  return window.__gmapsLoading;
}

function pinSvg(marker: MapMarker, selected: boolean): string {
  const base = markerStyle(marker.category);
  const color = marker.color ?? base.color;
  const d =
    MARKER_ICON_PATHS[marker.icon ?? base.icon] ?? MARKER_ICON_PATHS["map-pin"];
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 44 44"><circle cx="22" cy="22" r="19" fill="${color}" stroke="${selected ? "#ffd166" : "#fff"}" stroke-width="${selected ? 3 : 2}"/><g transform="translate(11 11) scale(0.0859)"><path fill="#fff" d="${d}"/></g></svg>`;
  return `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`;
}

/**
 * Mismo contrato que MapView pero sobre Google Maps JavaScript API. Se activa con
 * NEXT_PUBLIC_GOOGLE_MAPS_API_KEY. Sin clave real no se ha podido probar de extremo a extremo.
 */
export function GoogleMapView({
  markers,
  center,
  zoom = 13,
  className,
  line,
  fitBounds = true,
  refit = true,
  selectedId = null,
  onSelect,
  focus = null,
  bottomPadding = 0,
  apiKey,
}: MapViewProps & { apiKey: string }) {
  const containerRef = useRef<HTMLDivElement>(null);
  const mapRef = useRef<GMap | null>(null);
  const gRef = useRef<GoogleMapsNs | null>(null);
  const markerObjs = useRef<Map<string, GMarker>>(new Map());
  const lineRef = useRef<GPolyline | null>(null);
  const onSelectRef = useRef(onSelect);
  const markersRef = useRef(markers);
  const syncRef = useRef<() => void>(() => {});
  useEffect(() => {
    onSelectRef.current = onSelect;
    markersRef.current = markers;
  }, [onSelect, markers]);

  useEffect(() => {
    let cancelled = false;
    loadGoogleMaps(apiKey)
      .then((g) => {
        if (cancelled || !containerRef.current || mapRef.current) return;
        gRef.current = g;
        const map = new g.maps.Map(containerRef.current, {
          center: center
            ? { lat: center[1], lng: center[0] }
            : { lat: CITY.center.latitude, lng: CITY.center.longitude },
          zoom,
          mapTypeControl: false,
          streetViewControl: false,
          fullscreenControl: false,
          clickableIcons: false,
          gestureHandling: "greedy",
        });
        map.addListener("click", () => onSelectRef.current?.(null));
        mapRef.current = map;
        containerRef.current.dataset.mapLoaded = "true";
        syncRef.current();
      })
      .catch((err) => {
        if (containerRef.current)
          containerRef.current.dataset.mapError =
            err instanceof Error ? err.message : String(err);
      });
    return () => {
      cancelled = true;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [apiKey]);

  useEffect(() => {
    syncRef.current = () => {
      const g = gRef.current;
      const map = mapRef.current;
      if (!g || !map) return;
      const wanted = new Set(markersRef.current.map((m) => m.id));
      for (const [id, obj] of markerObjs.current) {
        if (!wanted.has(id)) {
          obj.setMap(null);
          markerObjs.current.delete(id);
        }
      }
      for (const m of markersRef.current) {
        const selected = m.id === selectedId;
        const icon = {
          url: pinSvg(m, selected),
          scaledSize: new g.maps.Size(selected ? 40 : 33, selected ? 40 : 33),
          anchor: new g.maps.Point(selected ? 20 : 16.5, selected ? 20 : 16.5),
        };
        const existing = markerObjs.current.get(m.id);
        if (existing) {
          existing.setIcon(icon);
          continue;
        }
        const obj = new g.maps.Marker({
          position: { lat: m.latitude, lng: m.longitude },
          map,
          title: m.title,
          icon,
        });
        obj.addListener("click", () => onSelectRef.current?.(m));
        markerObjs.current.set(m.id, obj);
      }
      if (line?.length && !lineRef.current) {
        lineRef.current = new g.maps.Polyline({
          path: line.map(([lng, lat]) => ({ lat, lng })),
          strokeColor: "#e0653a",
          strokeWeight: 4,
          map,
        });
      }
      if (fitBounds && refit && markersRef.current.length) {
        const b = new g.maps.LatLngBounds();
        for (const m of markersRef.current)
          b.extend({ lat: m.latitude, lng: m.longitude });
        for (const [lng, lat] of line ?? []) b.extend({ lat, lng });
        map.fitBounds(b, {
          top: 48,
          left: 48,
          right: 48,
          bottom: 48 + bottomPadding,
        });
      }
    };
  });

  useEffect(() => {
    syncRef.current();
  }, [markers, selectedId, line, fitBounds, refit, bottomPadding]);

  useEffect(() => {
    const map = mapRef.current;
    if (!map || !focus) return;
    map.panTo({ lat: focus[1], lng: focus[0] });
    if ((map.getZoom() ?? 0) < 16) map.setZoom(16);
  }, [focus]);

  return (
    <div
      ref={containerRef}
      className={cn(
        "h-[60vh] w-full overflow-hidden rounded-2xl bg-muted",
        className,
      )}
      role="region"
      aria-label="Mapa (Google Maps)"
    />
  );
}
