"use client";
import * as maplibregl from "maplibre-gl";
import type { GeoJSONSource, Map as MapLibreMap, MapMouseEvent } from "maplibre-gl";
import "maplibre-gl/dist/maplibre-gl.css";
import { useEffect, useRef } from "react";
import { CITY } from "@/lib/config";
import { cn } from "@/lib/utils";
import { drawMarkerImage, markerImageName, markerStyle } from "./marker-icons";

export interface MapMarker {
  id: string;
  latitude: number;
  longitude: number;
  title: string;
  subtitle?: string | null;
  href?: string;
  /** Categoría (decide icono y color por defecto) */
  category?: string;
  /** Icono explícito (clave de MARKER_STYLE / marker-icons.generated), p. ej. «tram», «tren», «bus» */
  icon?: string;
  color?: string;
  /** Escala del pin (1 = 33 px). Los vehículos en directo usan 1.15 */
  scale?: number;
  /** Compatibilidad: radio antiguo en px; se traduce a escala */
  size?: number;
  /** Foto para la tarjeta */
  image?: string | null;
  distance_m?: number;
  /** Rotación en grados (rumbo de un vehículo) */
  bearing?: number | null;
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
  /** Marcador seleccionado (resaltado) y callback al pulsar un pin o el fondo (null) */
  selectedId?: string | null;
  onSelect?: (marker: MapMarker | null) => void;
  /** Centrar suavemente en un punto cuando cambia */
  focus?: [number, number] | null;
  /** Espacio inferior reservado (tarjeta) para el encaje */
  bottomPadding?: number;
}

/** Estilo vectorial libre (OpenFreeMap «bright», datos OpenStreetMap). Configurable por NEXT_PUBLIC_MAP_STYLE_URL. */
export const STYLE_URL = process.env.NEXT_PUBLIC_MAP_STYLE_URL || "https://tiles.openfreemap.org/styles/bright";

export function markerColor(category?: string) {
  return markerStyle(category).color;
}

function resolveStyle(m: MapMarker) {
  const base = markerStyle(m.category);
  const icon = m.icon ?? base.icon;
  const color = m.color ?? base.color;
  const scale = m.scale ?? (m.size ? Math.max(0.8, Math.min(1.4, m.size / 8)) : 1);
  return { icon, color, scale };
}

/** Registra en el mapa las imágenes de pin (normal y seleccionado) que usen los marcadores. */
function ensureImages(map: MapLibreMap, markers: MapMarker[]) {
  const seen = new Set<string>();
  for (const m of markers) {
    const { icon, color } = resolveStyle(m);
    for (const selected of [false, true]) {
      const name = markerImageName(icon, color, selected);
      if (seen.has(name) || map.hasImage(name)) continue;
      seen.add(name);
      const img = drawMarkerImage(icon, color, { selected });
      if (img) map.addImage(name, img, { pixelRatio: 2 });
    }
  }
}

export function MapView({ markers, center, zoom = 13, className, cluster = true, line, fitBounds = true, showUserLocation = true, interactive = true, refit = true, selectedId = null, onSelect, focus = null, bottomPadding = 0 }: MapViewProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const mapRef = useRef<MapLibreMap | null>(null);
  const markersRef = useRef(markers);
  const selectedRef = useRef(selectedId);
  const onSelectRef = useRef(onSelect);
  useEffect(() => {
    markersRef.current = markers;
    selectedRef.current = selectedId;
    onSelectRef.current = onSelect;
  }, [markers, selectedId, onSelect]);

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
      map.addControl(new maplibregl.NavigationControl({ showCompass: false }), "bottom-right");
      if (showUserLocation) map.addControl(new maplibregl.GeolocateControl({ positionOptions: { enableHighAccuracy: true }, trackUserLocation: true }), "bottom-right");
    }

    const el = containerRef.current;
    map.on("error", (e) => {
      el.dataset.mapError = e.error?.message ?? "error";
    });
    map.once("idle", () => {
      el.dataset.mapIdle = "true";
    });
    map.on("load", () => {
      el.dataset.mapLoaded = "true";
      ensureImages(map, markersRef.current);
      map.addSource("points", { type: "geojson", data: toGeoJson(markersRef.current, selectedRef.current), cluster, clusterRadius: 44, clusterMaxZoom: 15 });
      if (cluster) {
        map.addLayer({ id: "clusters", type: "circle", source: "points", filter: ["has", "point_count"], paint: { "circle-color": "#1d3f5c", "circle-radius": ["step", ["get", "point_count"], 16, 10, 20, 50, 26], "circle-stroke-width": 2.5, "circle-stroke-color": "#fff" } });
        map.addLayer({ id: "cluster-count", type: "symbol", source: "points", filter: ["has", "point_count"], layout: { "text-field": ["get", "point_count_abbreviated"], "text-size": 12, "text-font": ["Noto Sans Bold"] }, paint: { "text-color": "#fff" } });
      }
      map.addLayer({
        id: "pins",
        type: "symbol",
        source: "points",
        filter: ["!", ["has", "point_count"]],
        layout: {
          "icon-image": ["get", "image"],
          "icon-size": ["*", ["coalesce", ["get", "scale"], 1], 0.75],
          "icon-allow-overlap": true,
          "icon-ignore-placement": false,
          "icon-anchor": "center",
          "icon-rotate": ["coalesce", ["get", "bearing"], 0],
          "icon-rotation-alignment": "map",
          "symbol-sort-key": ["case", ["get", "selected"], 0, 1],
          "text-field": ["step", ["zoom"], "", 14.5, ["get", "title"]],
          "text-font": ["Noto Sans Regular"],
          "text-size": 11,
          "text-offset": [0, 1.7],
          "text-anchor": "top",
          "text-optional": true,
          "text-max-width": 9,
        },
        paint: { "text-color": "#1d2d3d", "text-halo-color": "rgba(255,255,255,0.95)", "text-halo-width": 1.5 },
      });
      if (line?.length) {
        map.addSource("line", { type: "geojson", data: { type: "Feature", properties: {}, geometry: { type: "LineString", coordinates: line } } });
        map.addLayer({ id: "line-casing", type: "line", source: "line", paint: { "line-color": "#fff", "line-width": 7, "line-opacity": 0.9 } }, cluster ? "clusters" : "pins");
        map.addLayer({ id: "line", type: "line", source: "line", paint: { "line-color": "#e0653a", "line-width": 4, "line-opacity": 0.95 } }, cluster ? "clusters" : "pins");
      }
      if (cluster) {
        map.on("click", "clusters", async (e: MapMouseEvent) => {
          const f = map.queryRenderedFeatures(e.point, { layers: ["clusters"] })[0];
          const src = map.getSource("points") as GeoJSONSource;
          const z = await src.getClusterExpansionZoom(f.properties?.cluster_id as number);
          map.easeTo({ center: (f.geometry as GeoJSON.Point).coordinates as [number, number], zoom: z });
        });
      }
      map.on("click", "pins", (e: MapMouseEvent & { features?: maplibregl.MapGeoJSONFeature[] }) => {
        const f = e.features?.[0];
        if (!f) return;
        const id = String(f.properties?.id);
        const marker = markersRef.current.find((m) => m.id === id);
        if (!marker) return;
        if (onSelectRef.current) {
          onSelectRef.current(marker);
          return;
        }
        // Sin gestor externo: popup sencillo
        const p = f.properties as { title: string; subtitle?: string; href?: string };
        const coords = (f.geometry as GeoJSON.Point).coordinates as [number, number];
        const html = `<div style="font:13px system-ui;max-width:220px"><strong>${escapeHtml(p.title)}</strong>${p.subtitle ? `<br/><span style="color:#666">${escapeHtml(p.subtitle)}</span>` : ""}${p.href ? `<br/><a href="${p.href}" style="color:#1d3f5c;font-weight:600">Ver ficha →</a>` : ""}</div>`;
        new maplibregl.Popup({ offset: 18, closeButton: false }).setLngLat(coords).setHTML(html).addTo(map);
      });
      map.on("click", (e) => {
        if (!onSelectRef.current) return;
        const hits = map.queryRenderedFeatures(e.point, { layers: cluster ? ["pins", "clusters"] : ["pins"] });
        if (!hits.length) onSelectRef.current(null);
      });
      for (const layer of cluster ? ["clusters", "pins"] : ["pins"]) {
        map.on("mouseenter", layer, () => (map.getCanvas().style.cursor = "pointer"));
        map.on("mouseleave", layer, () => (map.getCanvas().style.cursor = ""));
      }
      fit(map, markersRef.current, line, fitBounds, center, bottomPadding);
    });

    return () => {
      map.remove();
      mapRef.current = null;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Datos y selección
  useEffect(() => {
    const map = mapRef.current;
    if (!map) return;
    const apply = () => {
      const src = map.getSource("points") as GeoJSONSource | undefined;
      if (!src) return;
      ensureImages(map, markers);
      src.setData(toGeoJson(markers, selectedId));
      if (refit) fit(map, markers, line, fitBounds, center, bottomPadding);
    };
    if (map.isStyleLoaded()) apply();
    else map.once("load", apply);
  }, [markers, line, fitBounds, center, refit, selectedId, bottomPadding]);

  // Enfoque puntual (dirección elegida, resultado del buscador)
  useEffect(() => {
    const map = mapRef.current;
    if (!map || !focus) return;
    map.easeTo({ center: focus, zoom: Math.max(map.getZoom(), 16), duration: 600, padding: { bottom: bottomPadding, top: 0, left: 0, right: 0 } });
  }, [focus, bottomPadding]);

  return <div ref={containerRef} className={cn("h-[60vh] w-full overflow-hidden rounded-2xl bg-muted", className)} role="region" aria-label="Mapa" />;
}

function toGeoJson(markers: MapMarker[], selectedId: string | null): GeoJSON.FeatureCollection {
  return {
    type: "FeatureCollection",
    features: markers.map((m) => {
      const { icon, color, scale } = resolveStyle(m);
      const selected = m.id === selectedId;
      return {
        type: "Feature",
        properties: { id: m.id, title: m.title, subtitle: m.subtitle ?? "", href: m.href ?? "", image: markerImageName(icon, color, selected), scale: selected ? scale * 1.2 : scale, bearing: m.bearing ?? 0, selected },
        geometry: { type: "Point", coordinates: [m.longitude, m.latitude] },
      };
    }),
  };
}

function fit(map: MapLibreMap, markers: MapMarker[], line: Array<[number, number]> | undefined, fitBounds: boolean, center?: [number, number], bottomPadding = 0) {
  if (!fitBounds) return;
  const coords: Array<[number, number]> = [...markers.map((m) => [m.longitude, m.latitude] as [number, number]), ...(line ?? [])];
  if (coords.length === 0) return;
  if (coords.length === 1) {
    map.easeTo({ center: center ?? coords[0], zoom: 15, padding: { bottom: bottomPadding, top: 0, left: 0, right: 0 } });
    return;
  }
  const b = coords.reduce((acc, c) => acc.extend(c), new maplibregl.LngLatBounds(coords[0], coords[0]));
  map.fitBounds(b, { padding: { top: 48, left: 48, right: 48, bottom: 48 + bottomPadding }, maxZoom: 15, duration: 400 });
}

function escapeHtml(s: string) {
  return s.replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c] ?? c);
}
