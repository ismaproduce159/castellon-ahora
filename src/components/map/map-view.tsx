"use client";
import * as maplibregl from "maplibre-gl";
import type { GeoJSONSource, Map as MapLibreMap, MapMouseEvent } from "maplibre-gl";
import "maplibre-gl/dist/maplibre-gl.css";
import { useEffect, useRef } from "react";
import { CITY } from "@/lib/config";
import { cn } from "@/lib/utils";

export interface MapMarker {
  id: string;
  latitude: number;
  longitude: number;
  title: string;
  subtitle?: string | null;
  href?: string;
  category?: string;
  color?: string;
  /** Radio del punto en px (por defecto 8); los vehículos en directo usan 11 */
  size?: number;
}

export interface MapViewProps {
  markers: MapMarker[];
  center?: [number, number]; // [lng, lat]
  zoom?: number;
  className?: string;
  cluster?: boolean;
  line?: Array<[number, number]>;
  fitBounds?: boolean;
  showUserLocation?: boolean;
  interactive?: boolean;
  /** Volver a encajar el mapa cuando cambian los marcadores (false para mapas en directo) */
  refit?: boolean;
}

/** Estilo vectorial libre (OpenFreeMap, datos OpenStreetMap). Configurable por NEXT_PUBLIC_MAP_STYLE_URL. */
const STYLE_URL = process.env.NEXT_PUBLIC_MAP_STYLE_URL || "https://tiles.openfreemap.org/styles/liberty";

const CATEGORY_COLORS: Record<string, string> = {
  restaurantes: "#e0653a", arroces: "#e0653a", tapas: "#e0653a", sushi: "#e0653a", cafeterias: "#c78b2b", bares: "#b8552e", pubs: "#b8552e", discotecas: "#7b3fa0", "beach-clubs": "#1f8fa8",
  playas: "#1f8fa8", monumentos: "#2f5d7c", museos: "#4b6a8a", parques: "#3a8a5c", ocio: "#7b3fa0", compras: "#a8552f", eventos: "#e39b2b", transporte: "#1d3f5c", parking: "#666", servicios: "#666", turismo: "#2f5d7c", alquileres: "#e39b2b", promociones: "#e0653a", cultura: "#4b6a8a",
};

export function markerColor(category?: string) {
  return (category && CATEGORY_COLORS[category]) || "#1d3f5c";
}

export function MapView({ markers, center, zoom = 13, className, cluster = true, line, fitBounds = true, showUserLocation = true, interactive = true, refit = true }: MapViewProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const mapRef = useRef<MapLibreMap | null>(null);
  const markersRef = useRef(markers);
  useEffect(() => {
    markersRef.current = markers;
  }, [markers]);

  useEffect(() => {
    if (!containerRef.current || mapRef.current) return;
    // Worker servido desde public/ (ver scripts/copy-maplibre.mjs): Turbopack no resuelve el worker por import.meta.url
    maplibregl.setWorkerUrl("/maplibre/maplibre-gl-worker.mjs");
    const map = new maplibregl.Map({
      container: containerRef.current,
      style: STYLE_URL,
      center: center ?? [CITY.center.longitude, CITY.center.latitude],
      zoom,
      attributionControl: { compact: true },
      interactive,
      cooperativeGestures: false,
    });
    mapRef.current = map;
    if (interactive) {
      map.addControl(new maplibregl.NavigationControl({ showCompass: false }), "top-right");
      if (showUserLocation) map.addControl(new maplibregl.GeolocateControl({ positionOptions: { enableHighAccuracy: false }, trackUserLocation: false }), "top-right");
    }

    // Estado observable del mapa (útil para tests e2e y depuración)
    const el = containerRef.current;
    map.on("error", (e) => {
      el.dataset.mapError = e.error?.message ?? "error";
    });
    map.once("idle", () => {
      el.dataset.mapIdle = "true";
    });
    map.on("load", () => {
      el.dataset.mapLoaded = "true";
      map.addSource("points", { type: "geojson", data: toGeoJson(markersRef.current), cluster, clusterRadius: 48, clusterMaxZoom: 15 });
      if (cluster) {
        map.addLayer({ id: "clusters", type: "circle", source: "points", filter: ["has", "point_count"], paint: { "circle-color": "#1d3f5c", "circle-radius": ["step", ["get", "point_count"], 16, 10, 20, 50, 26], "circle-stroke-width": 2, "circle-stroke-color": "#fff" } });
        map.addLayer({ id: "cluster-count", type: "symbol", source: "points", filter: ["has", "point_count"], layout: { "text-field": ["get", "point_count_abbreviated"], "text-size": 12 }, paint: { "text-color": "#fff" } });
      }
      map.addLayer({ id: "unclustered", type: "circle", source: "points", filter: ["!", ["has", "point_count"]], paint: { "circle-color": ["get", "color"], "circle-radius": ["coalesce", ["get", "size"], 8], "circle-stroke-width": 2, "circle-stroke-color": "#fff" } });
      if (line?.length) {
        map.addSource("line", { type: "geojson", data: { type: "Feature", properties: {}, geometry: { type: "LineString", coordinates: line } } });
        map.addLayer({ id: "line", type: "line", source: "line", paint: { "line-color": "#e0653a", "line-width": 4, "line-opacity": 0.85 } }, cluster ? "clusters" : "unclustered");
      }
      map.on("click", "clusters", async (e: MapMouseEvent) => {
        const f = map.queryRenderedFeatures(e.point, { layers: ["clusters"] })[0];
        const src = map.getSource("points") as GeoJSONSource;
        const z = await src.getClusterExpansionZoom(f.properties?.cluster_id as number);
        map.easeTo({ center: (f.geometry as GeoJSON.Point).coordinates as [number, number], zoom: z });
      });
      map.on("click", "unclustered", (e: MapMouseEvent & { features?: maplibregl.MapGeoJSONFeature[] }) => {
        const f = e.features?.[0];
        if (!f) return;
        const p = f.properties as { title: string; subtitle?: string; href?: string };
        const coords = (f.geometry as GeoJSON.Point).coordinates as [number, number];
        const html = `<div style="font:13px system-ui;max-width:220px"><strong>${escapeHtml(p.title)}</strong>${p.subtitle ? `<br/><span style="color:#666">${escapeHtml(p.subtitle)}</span>` : ""}${p.href ? `<br/><a href="${p.href}" style="color:#1d3f5c;font-weight:600">Ver ficha →</a>` : ""}</div>`;
        new maplibregl.Popup({ offset: 12, closeButton: false }).setLngLat(coords).setHTML(html).addTo(map);
      });
      for (const layer of ["clusters", "unclustered"]) {
        map.on("mouseenter", layer, () => (map.getCanvas().style.cursor = "pointer"));
        map.on("mouseleave", layer, () => (map.getCanvas().style.cursor = ""));
      }
      fit(map, markersRef.current, line, fitBounds, center);
    });

    return () => {
      map.remove();
      mapRef.current = null;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    const map = mapRef.current;
    if (!map) return;
    const apply = () => {
      const src = map.getSource("points") as GeoJSONSource | undefined;
      if (src) {
        src.setData(toGeoJson(markers));
        if (refit) fit(map, markers, line, fitBounds, center);
      }
    };
    if (map.isStyleLoaded()) apply();
    else map.once("load", apply);
  }, [markers, line, fitBounds, center, refit]);

  return <div ref={containerRef} className={cn("h-[60vh] w-full overflow-hidden rounded-2xl bg-muted", className)} role="region" aria-label="Mapa" />;
}

function toGeoJson(markers: MapMarker[]): GeoJSON.FeatureCollection {
  return {
    type: "FeatureCollection",
    features: markers.map((m) => ({
      type: "Feature",
      properties: { id: m.id, title: m.title, subtitle: m.subtitle ?? "", href: m.href ?? "", color: m.color ?? markerColor(m.category), size: m.size ?? 8 },
      geometry: { type: "Point", coordinates: [m.longitude, m.latitude] },
    })),
  };
}

function fit(map: MapLibreMap, markers: MapMarker[], line: Array<[number, number]> | undefined, fitBounds: boolean, center?: [number, number]) {
  if (!fitBounds) return;
  const coords: Array<[number, number]> = [...markers.map((m) => [m.longitude, m.latitude] as [number, number]), ...(line ?? [])];
  if (coords.length === 0) return;
  if (coords.length === 1) {
    map.easeTo({ center: center ?? coords[0], zoom: 15 });
    return;
  }
  const b = coords.reduce((acc, c) => acc.extend(c), new maplibregl.LngLatBounds(coords[0], coords[0]));
  map.fitBounds(b, { padding: 48, maxZoom: 15, duration: 400 });
}

function escapeHtml(s: string) {
  return s.replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c] ?? c);
}
