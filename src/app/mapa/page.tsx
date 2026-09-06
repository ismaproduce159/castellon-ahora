import { PageHeader } from "@/components/common/section";
import { MapExplorer, type MapCategory } from "@/components/map/map-explorer";
import type { MapMarker } from "@/components/map/map-view";
import { getBeaches } from "@/lib/data/beaches";
import { getEvents } from "@/lib/data/events";
import { getPlaces } from "@/lib/data/places";
import { listActivePromotions } from "@/lib/data/promotions";
import { listRentals } from "@/lib/data/rentals";
import { getStops } from "@/lib/data/transport";
import { PLACE_CATEGORIES } from "@/lib/schemas";
import { breadcrumbJsonLd, JsonLdScript } from "@/lib/seo/jsonld";
import { buildMetadata } from "@/lib/seo/metadata";

// Contenido dependiente de fuentes en vivo: se renderiza en cada petición (sin prerender en build)
export const dynamic = "force-dynamic";

export const metadata = buildMetadata({
  title: "Mapa de Castellón: restaurantes, playas, eventos, transporte y alquileres",
  description: "Mapa interactivo de Castelló de la Plana y el Grao con restaurantes, monumentos, museos, playas, paradas de transporte, eventos, promociones y alquileres.",
  path: "/mapa",
});

const PLACE_LABEL = Object.fromEntries(PLACE_CATEGORIES.map((c) => [c.slug, c.label]));

export default async function MapPage() {
  const [places, beaches, events, promos, rentals, stops] = await Promise.all([
    getPlaces({ limit: 500 }),
    getBeaches(),
    getEvents({ limit: 200 }).catch(() => []),
    listActivePromotions({ limit: 200 }),
    listRentals({ limit: 100 }),
    getStops({ kind: "TRAM", limit: 200 }).catch(() => []),
  ]);
  const markers: MapMarker[] = [
    ...places.filter((p) => p.latitude !== null && p.longitude !== null).map((p) => ({ id: p.id, latitude: p.latitude!, longitude: p.longitude!, title: p.name, subtitle: PLACE_LABEL[p.category], href: `/lugares/${p.slug}`, category: p.category })),
    ...beaches.map((b) => ({ id: b.id, latitude: b.latitude, longitude: b.longitude, title: b.name, subtitle: "Playa", href: `/playas/${b.slug}`, category: "playas" })),
    ...events.filter((e) => e.latitude !== null && e.longitude !== null).map((e) => ({ id: e.id, latitude: e.latitude!, longitude: e.longitude!, title: e.title, subtitle: e.start_date, href: `/eventos/${e.slug}`, category: "eventos" })),
    ...promos.filter((p) => p.latitude !== null && p.longitude !== null).map((p) => ({ id: p.id, latitude: p.latitude!, longitude: p.longitude!, title: p.title, subtitle: p.business_name, href: `/promociones/${p.slug}`, category: "promociones" })),
    ...rentals.items.filter((r) => r.latitude !== null && r.longitude !== null).map((r) => ({ id: r.id, latitude: r.latitude!, longitude: r.longitude!, title: r.title, subtitle: `${r.price} €/mes (ubicación aproximada)`, href: `/alquileres/${r.slug}`, category: "alquileres" })),
    ...stops.map((s) => ({ id: s.id, latitude: s.latitude, longitude: s.longitude, title: s.name, subtitle: `TRAM ${s.route_short_names.join(", ")}`, href: `/transporte/paradas/${encodeURIComponent(s.id)}`, category: "transporte" })),
  ];
  const counts = new Map<string, number>();
  for (const m of markers) counts.set(m.category ?? "otros", (counts.get(m.category ?? "otros") ?? 0) + 1);
  const labels: Record<string, string> = { ...PLACE_LABEL, eventos: "Eventos", promociones: "Promociones", alquileres: "Alquileres", transporte: "Transporte (TRAM)" };
  const categories: MapCategory[] = [...counts.entries()].map(([key, count]) => ({ key, label: labels[key] ?? key, count })).sort((a, b) => b.count - a.count);
  return (
    <>
      <JsonLdScript data={breadcrumbJsonLd([{ name: "Inicio", href: "/" }, { name: "Mapa", href: "/mapa" }])} />
      <PageHeader eyebrow="Explora" title="Mapa de Castellón" subtitle="Filtra por categoría y pulsa «Cerca de mí» en el mapa para centrarlo en tu posición." />
      <div className="container-app">
        <MapExplorer markers={markers} categories={categories} />
      </div>
    </>
  );
}
