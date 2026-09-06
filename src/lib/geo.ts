import { CITY } from "@/lib/config";

export interface LatLng {
  latitude: number;
  longitude: number;
}

const R = 6371000; // metros

/** Distancia Haversine en metros. */
export function distanceMeters(a: LatLng, b: LatLng): number {
  const toRad = (x: number) => (x * Math.PI) / 180;
  const dLat = toRad(b.latitude - a.latitude);
  const dLon = toRad(b.longitude - a.longitude);
  const la1 = toRad(a.latitude);
  const la2 = toRad(b.latitude);
  const h = Math.sin(dLat / 2) ** 2 + Math.cos(la1) * Math.cos(la2) * Math.sin(dLon / 2) ** 2;
  return 2 * R * Math.asin(Math.sqrt(h));
}

export function formatDistance(m: number): string {
  if (m < 1000) return `${Math.round(m / 10) * 10} m`;
  return `${(m / 1000).toFixed(m < 10000 ? 1 : 0)} km`;
}

export function isInsideCastellonBbox(p: LatLng): boolean {
  const { bbox } = CITY;
  return p.latitude >= bbox.minLat && p.latitude <= bbox.maxLat && p.longitude >= bbox.minLon && p.longitude <= bbox.maxLon;
}

/**
 * Desplaza una coordenada de forma determinista (según una semilla) hasta ~radiusM
 * para mostrar ubicaciones aproximadas sin revelar la exacta.
 */
export function approximateLocation(p: LatLng, seed: string, radiusM = 250): LatLng {
  let h = 2166136261;
  for (let i = 0; i < seed.length; i++) h = Math.imul(h ^ seed.charCodeAt(i), 16777619) >>> 0;
  const angle = ((h % 3600) / 3600) * 2 * Math.PI;
  const dist = (((h >>> 8) % 1000) / 1000) * radiusM;
  const dLat = (dist * Math.cos(angle)) / 111320;
  const dLon = (dist * Math.sin(angle)) / (111320 * Math.cos((p.latitude * Math.PI) / 180));
  return { latitude: +(p.latitude + dLat).toFixed(5), longitude: +(p.longitude + dLon).toFixed(5) };
}

export function withinRadius<T extends { latitude: number | null | undefined; longitude: number | null | undefined }>(items: T[], center: LatLng, radiusM: number) {
  return items
    .filter((i): i is T & LatLng => typeof i.latitude === "number" && typeof i.longitude === "number")
    .map((i) => ({ item: i, distance: distanceMeters(center, i) }))
    .filter((x) => x.distance <= radiusM)
    .sort((a, b) => a.distance - b.distance);
}

export function parseLatLng(lat: unknown, lon: unknown): LatLng | null {
  const la = Number(lat);
  const lo = Number(lon);
  if (!Number.isFinite(la) || !Number.isFinite(lo) || Math.abs(la) > 90 || Math.abs(lo) > 180) return null;
  return { latitude: la, longitude: lo };
}
