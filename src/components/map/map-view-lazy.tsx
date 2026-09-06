"use client";
import dynamic from "next/dynamic";
import type { MapViewProps } from "./map-view";

const loading = () => <div className="h-[60vh] w-full animate-pulse rounded-2xl bg-muted" aria-busy="true" aria-label="Cargando mapa" />;

/** El mapa (MapLibre ~200 KB) solo se carga en cliente y cuando se necesita. */
const MapViewInner = dynamic(() => import("./map-view").then((m) => m.MapView), { ssr: false, loading });
/** Proveedor alternativo: Google Maps (requiere NEXT_PUBLIC_GOOGLE_MAPS_API_KEY; cuenta y facturación del propietario). */
const GoogleMapInner = dynamic(() => import("./google-map-view").then((m) => m.GoogleMapView), { ssr: false, loading });

const GOOGLE_KEY = process.env.NEXT_PUBLIC_GOOGLE_MAPS_API_KEY;

export function MapViewLazy(props: MapViewProps) {
  if (GOOGLE_KEY) return <GoogleMapInner {...props} apiKey={GOOGLE_KEY} />;
  return <MapViewInner {...props} />;
}
