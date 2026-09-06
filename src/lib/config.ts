/**
 * Configuración pública (segura para cliente y servidor).
 * Los valores NEXT_PUBLIC_* se inyectan en build; se referencian literalmente
 * para que Next.js pueda sustituirlos en el bundle del navegador.
 */
export const APP_NAME = process.env.NEXT_PUBLIC_APP_NAME || "Castellón Ahora";
export const APP_URL = (process.env.NEXT_PUBLIC_APP_URL || "http://localhost:3000").replace(/\/$/, "");
export const DEFAULT_LOCALE = (process.env.NEXT_PUBLIC_DEFAULT_LOCALE || "es") as "es" | "va" | "en";

export const CITY = {
  name: "Castelló de la Plana",
  shortName: "Castellón",
  province: "Castellón",
  region: "Comunitat Valenciana",
  country: "ES",
  timezone: "Europe/Madrid",
  /** Centro aproximado de la ciudad (Plaça Major). Fuente: OpenStreetMap/Nominatim. */
  center: { latitude: 39.986, longitude: -0.0373 },
  /** Centro del Grau (Planetari). Fuente: OpenStreetMap/Nominatim. */
  graoCenter: { latitude: 39.9793, longitude: 0.0221 },
  /** Bounding box amplia para validar coordenadas (municipio + entorno) */
  bbox: { minLat: 39.85, maxLat: 40.15, minLon: -0.2, maxLon: 0.15 },
} as const;

export const SUPABASE_PUBLIC = {
  url: process.env.NEXT_PUBLIC_SUPABASE_URL || "",
  anonKey: process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY || process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY || "",
};

/** true cuando existen credenciales públicas de Supabase (cliente o servidor). */
export function isSupabaseConfigured(): boolean {
  return Boolean(SUPABASE_PUBLIC.url && SUPABASE_PUBLIC.anonKey);
}

export const LIMITS = {
  rentalImagesMax: 12,
  homePromotionsMax: 8,
  searchResultsMax: 40,
} as const;
