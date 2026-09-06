import Link from "next/link";
import { EmptyState } from "@/components/common/empty-state";
import { RentalCard } from "@/components/cards/rental-card";
import { CardGrid, SeoLanding } from "@/components/seo/landing";
import { listRentals } from "@/lib/data/rentals";
import { buildMetadata } from "@/lib/seo/metadata";

const FILTERS = { property_type: "PISO" as const, bedrooms: 2 };

export async function generateMetadata() {
  const { items } = await listRentals({ ...FILTERS, limit: 60 });
  return buildMetadata({ title: "Pisos de 2 habitaciones en alquiler en Castellón", description: "Pisos de dos o más habitaciones en alquiler en Castelló de la Plana.", path: "/alquileres/pisos-2-habitaciones", noIndex: items.filter((r) => !r.is_demo).length < 3 });
}

export default async function Page() {
  const { items, total } = await listRentals({ ...FILTERS, limit: 60 });
  return (
    <SeoLanding eyebrow="Vivienda" title="Pisos de 2 habitaciones en alquiler en Castellón" intro="Pisos de dos o más habitaciones en alquiler en Castelló de la Plana." path="/alquileres/pisos-2-habitaciones" links={[["/alquileres", "Todos los alquileres"], ["/alquileres/pisos", "Pisos"], ["/alquileres/habitaciones", "Habitaciones"], ["/alquileres/grao", "Grao"], ["/alquileres/centro", "Centro"], ["/alquileres/menos-de-800", "Menos de 800 €"], ["/publicar-alquiler", "Publicar anuncio"]]}>
      <p className="text-sm text-muted-foreground">{total} anuncio{total === 1 ? "" : "s"} publicados. <Link href="/publicar-alquiler" className="underline">Publica el tuyo gratis</Link>.</p>
      {items.length ? <CardGrid>{items.map((r) => <RentalCard key={r.id} rental={r} />)}</CardGrid> : <EmptyState title="Todavía no hay anuncios para este filtro" />}
    </SeoLanding>
  );
}
