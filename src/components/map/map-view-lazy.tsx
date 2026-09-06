"use client";
import dynamic from "next/dynamic";
import type { MapViewProps } from "./map-view";

/** El mapa (MapLibre ~200 KB) solo se carga en cliente y cuando se necesita. */
const MapViewInner = dynamic(() => import("./map-view").then((m) => m.MapView), {
  ssr: false,
  loading: () => <div className="h-[60vh] w-full animate-pulse rounded-2xl bg-muted" aria-busy="true" aria-label="Cargando mapa" />,
});

export function MapViewLazy(props: MapViewProps) {
  return <MapViewInner {...props} />;
}
