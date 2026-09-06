import type { MetadataRoute } from "next";
import { APP_URL } from "@/lib/config";
import { localeAlternates } from "@/i18n/routing";
import { GUIDES } from "@/content/guides";
import { getBeaches } from "@/lib/data/beaches";
import { getEventSlugs } from "@/lib/data/events";
import { getPlaces } from "@/lib/data/places";
import { getPromotionSlugs } from "@/lib/data/promotions";
import { getRentalSlugs } from "@/lib/data/rentals";

// Contenido dependiente de fuentes en vivo: se renderiza en cada petición (sin prerender en build)
export const dynamic = "force-dynamic";

const STATIC = ["", "/eventos", "/lugares", "/restaurantes", "/playas", "/transporte", "/transporte/autobuses", "/transporte/tram", "/tiempo", "/mapa", "/noticias", "/promociones", "/alquileres", "/publicar-alquiler", "/negocios", "/acerca-de", "/contacto", "/privacidad", "/cookies", "/terminos",
  "/que-hacer-hoy-en-castellon", "/eventos-este-fin-de-semana", "/restaurantes-en-castellon", "/restaurantes-en-el-grao", "/playas-de-castellon", "/alquileres-en-castellon", "/pisos-en-alquiler-en-castellon", "/habitaciones-en-alquiler-en-castellon", "/alquileres-en-el-grao", "/promociones-en-castellon",
  "/alquileres/pisos", "/alquileres/habitaciones", "/alquileres/grao", "/alquileres/centro", "/alquileres/pisos-2-habitaciones", "/alquileres/menos-de-800",
  "/explorar", "/guias", ...GUIDES.map((g) => `/guias/${g.slug}`)];

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const [events, places, beaches, promos, rentals] = await Promise.all([getEventSlugs().catch(() => []), getPlaces({ limit: 500 }).catch(() => []), getBeaches(), getPromotionSlugs().catch(() => []), getRentalSlugs().catch(() => [])]);
  const now = new Date();
  const alt = (p: string) => ({ languages: localeAlternates(p || "/", APP_URL) });
  return [
    ...STATIC.map((p) => ({ url: ``, lastModified: now, changeFrequency: (p === "" ? "hourly" : "daily") as "hourly" | "daily", priority: p === "" ? 1 : 0.7, alternates: alt(p) })),
    ...events.map((e) => ({ url: `${APP_URL}/eventos/${e.slug}`, lastModified: e.updated_at ? new Date(e.updated_at) : now, changeFrequency: "daily" as const, priority: 0.6 })),
    ...places.map((p) => ({ url: `${APP_URL}/lugares/${p.slug}`, lastModified: p.updated_at ? new Date(p.updated_at) : now, changeFrequency: "weekly" as const, priority: 0.6 })),
    ...beaches.map((b) => ({ url: `${APP_URL}/playas/${b.slug}`, lastModified: now, changeFrequency: "weekly" as const, priority: 0.6 })),
    ...promos.map((p) => ({ url: `${APP_URL}/promociones/${p.slug}`, lastModified: p.updated_at ? new Date(p.updated_at) : now, changeFrequency: "daily" as const, priority: 0.5 })),
    ...rentals.map((r) => ({ url: `${APP_URL}/alquileres/${r.slug}`, lastModified: r.updated_at ? new Date(r.updated_at) : now, changeFrequency: "daily" as const, priority: 0.6 })),
  ];
}
