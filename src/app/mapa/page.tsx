import { MapExplorer, type MapCategory } from "@/components/map/map-explorer";
import type { MapMarker } from "@/components/map/map-view";
import { getBeaches } from "@/lib/data/beaches";
import { getEvents } from "@/lib/data/events";
import { getPlaces } from "@/lib/data/places";
import { listActivePromotions } from "@/lib/data/promotions";
import { listRentals } from "@/lib/data/rentals";
import { getStops } from "@/lib/data/transport";
import { PLACE_CATEGORIES, type TransportKind } from "@/lib/schemas";
import { breadcrumbJsonLd, JsonLdScript } from "@/lib/seo/jsonld";
import { buildMetadata } from "@/lib/seo/metadata";

// Contenido dependiente de fuentes en vivo: se renderiza en cada petición (sin prerender en build)
export const dynamic = "force-dynamic";

export const metadata = buildMetadata({
  title: "Mapa de Castellón: restaurantes, playas, eventos, transporte y alquileres",
  description: "Mapa interactivo de Castelló de la Plana y el Grao con restaurantes, monumentos, museos, playas, paradas de bus y TRAM, trenes en directo, eventos, promociones y alquileres.",
  path: "/mapa",
});

const PLACE_LABEL = Object.fromEntries(PLACE_CATEGORIES.map((c) => [c.slug, c.label]));
const STOP_ICON: Record<TransportKind, string> = { TRAM: "tram", CERCANIAS: "tren", URBANO: "bus", INTERURBANO: "bus" };
const STOP_COLOR: Record<TransportKind, string> = { TRAM: "#c0392b", CERCANIAS: "#7b2d8e", URBANO: "#1d3f5c", INTERURBANO: "#2e7d6b" };

export default async function MapPage({ searchParams }: PageProps<"/mapa">) {
  const sp = await searchParams;
  const [places, beaches, events, promos, rentals, stops] = await Promise.all([
    getPlaces({ limit: 200 }).then(async (first) => (first.length < 200 ? first : [...first, ...(await Promise.all(PLACE_CATEGORIES.map((c) => getPlaces({ category: c.slug, limit: 200 })))).flat()])).then((l) => [...new Map(l.map((p) => [p.id, p])).values()]),
    getBeaches(),
    getEvents({ limit: 200 }).catch(() => []),
    listActivePromotions({ limit: 200 }),
    listRentals({ limit: 100 }),
    getStops({ limit: 3000 }).catch(() => []),
  ]);
  const markers: MapMarker[] = [
    ...places.filter((p) => p.latitude !== null && p.longitude !== null).map((p) => ({ id: p.id, latitude: p.latitude!, longitude: p.longitude!, title: p.name, subtitle: [PLACE_LABEL[p.category], p.district].filter(Boolean).join(" · "), href: `/lugares/${p.slug}`, category: p.category, image: p.image_url })),
    ...beaches.map((b) => ({ id: b.id, latitude: b.latitude, longitude: b.longitude, title: b.name, subtitle: "Playa", href: `/playas/${b.slug}`, category: "playas", image: b.image_url })),
    ...events.filter((e) => e.latitude !== null && e.longitude !== null).map((e) => ({ id: e.id, latitude: e.latitude!, longitude: e.longitude!, title: e.title, subtitle: [e.start_date, e.venue].filter(Boolean).join(" · "), href: `/eventos/${e.slug}`, category: "eventos", image: e.image_url })),
    ...promos.filter((p) => p.latitude !== null && p.longitude !== null).map((p) => ({ id: p.id, latitude: p.latitude!, longitude: p.longitude!, title: p.title, subtitle: p.business_name, href: `/promociones/${p.slug}`, category: "promociones", image: p.image_url })),
    ...rentals.items.filter((r) => r.latitude !== null && r.longitude !== null).map((r) => ({ id: r.id, latitude: r.latitude!, longitude: r.longitude!, title: r.title, subtitle: `${r.price} €/mes (ubicación aproximada)`, href: `/alquileres/${r.slug}`, category: "alquileres" })),
    ...stops.map((s) => ({ id: s.id, latitude: s.latitude, longitude: s.longitude, title: s.name, subtitle: `${s.kind === "TRAM" ? "TRAM" : s.kind === "CERCANIAS" ? "Cercanías" : s.kind === "URBANO" ? "Bus urbano" : "Interurbano"} ${s.route_short_names.slice(0, 6).join(", ")}`, href: `/transporte/paradas/${encodeURIComponent(s.id)}`, category: "transporte", icon: STOP_ICON[s.kind], color: STOP_COLOR[s.kind] })),
  ];
  const counts = new Map<string, number>();
  for (const m of markers) counts.set(m.category ?? "otros", (counts.get(m.category ?? "otros") ?? 0) + 1);
  const labels: Record<string, string> = { ...PLACE_LABEL, eventos: "Eventos", promociones: "Promociones", alquileres: "Alquileres", transporte: "Paradas" };
  const categories: MapCategory[] = [...counts.entries()].map(([key, count]) => ({ key, label: labels[key] ?? key, count })).sort((a, b) => b.count - a.count);

  // Dirección elegida en el buscador (/mapa?lat&lng&q) → pin destacado y mapa centrado
  const lat = Number(sp.lat);
  const lng = Number(sp.lng);
  const focus: MapMarker | null = Number.isFinite(lat) && Number.isFinite(lng) && lat > 39.5 && lat < 40.5 && lng > -0.6 && lng < 0.6 ? { id: "focus", latitude: lat, longitude: lng, title: typeof sp.q === "string" && sp.q ? sp.q.slice(0, 120) : "Ubicación elegida", subtitle: "Direcciones: © Dirección General del Catastro", category: "direccion", scale: 1.2 } : null;
  const initialCategories = typeof sp.category === "string" && counts.has(sp.category) ? [sp.category] : undefined;
  return (
    <>
      <JsonLdScript data={breadcrumbJsonLd([{ name: "Inicio", href: "/" }, { name: "Mapa", href: "/mapa" }])} />
      <h1 className="sr-only">Mapa de Castellón</h1>
      <div className="container-app pt-3">
        <MapExplorer markers={markers} categories={categories} focus={focus} initialCategories={initialCategories} />
        <p className="mt-2 text-xs text-muted-foreground">Mapa © OpenStreetMap contributors · OpenFreeMap. Paradas y trenes en directo: GVA, Ajuntament de Castelló/TUCS y Renfe. Direcciones: © D. G. del Catastro.</p>
      </div>
    </>
  );
}
