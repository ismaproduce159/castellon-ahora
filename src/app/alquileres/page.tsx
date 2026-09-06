import Link from "next/link";
import { Suspense } from "react";
import { PlusCircle } from "@phosphor-icons/react/dist/ssr";
import { EmptyState } from "@/components/common/empty-state";
import { NearMeButton, NearMePlaceholder } from "@/components/common/near-me-button";
import { CardGrid, PageHeader } from "@/components/common/section";
import { RentalCard } from "@/components/cards/rental-card";
import { RentalFilters } from "@/components/rentals/rental-filters";
import { RentalAlertForm } from "@/components/rentals/rental-alert-form";
import { getRentalZones, getRentalsNearby, listRentals } from "@/lib/data/rentals";
import { APP_NAME } from "@/lib/config";
import { RentalFiltersSchema } from "@/lib/schemas";
import { breadcrumbJsonLd, JsonLdScript } from "@/lib/seo/jsonld";
import { buildMetadata } from "@/lib/seo/metadata";

export const metadata = buildMetadata({
  title: `Alquileres en Castellón: pisos, habitaciones y apartamentos | ${APP_NAME}`,
  description: "Pisos, apartamentos, habitaciones, estudios y casas en alquiler en Castelló de la Plana, el Grao y la playa. Filtros por precio, zona, habitaciones, mascotas y parking. Contacta directamente con el anunciante.",
  path: "/alquileres",
});

export default async function RentalsPage({ searchParams }: PageProps<"/alquileres">) {
  const sp = await searchParams;
  const parsed = RentalFiltersSchema.safeParse(sp);
  const filters = parsed.success ? parsed.data : RentalFiltersSchema.parse({});
  const lat = Number(sp.lat);
  const lng = Number(sp.lng);
  const near = Number.isFinite(lat) && Number.isFinite(lng);
  const [result, zones] = await Promise.all([near ? getRentalsNearby({ latitude: lat, longitude: lng }, 3000, 60).then((items) => ({ items, total: items.length, page: 1, page_size: 60 })) : listRentals(filters), getRentalZones()]);
  const pages = Math.max(1, Math.ceil(result.total / result.page_size));
  const pageLink = (p: number) => {
    const q = new URLSearchParams();
    for (const [k, v] of Object.entries(sp)) if (typeof v === "string" && v && k !== "page") q.set(k, v);
    if (p > 1) q.set("page", String(p));
    const s = q.toString();
    return `/alquileres${s ? `?${s}` : ""}`;
  };
  return (
    <>
      <JsonLdScript data={breadcrumbJsonLd([{ name: "Inicio", href: "/" }, { name: "Alquileres", href: "/alquileres" }])} />
      <PageHeader eyebrow="Vivienda" title="Alquileres en Castellón" subtitle="Pisos, habitaciones, apartamentos y casas publicados por propietarios e inmobiliarias. Anuncios revisados antes de publicarse.">
        <div className="flex flex-wrap items-center gap-2">
          <Link href="/publicar-alquiler" className="inline-flex h-9 items-center gap-1.5 rounded-full bg-sun px-3.5 text-sm font-semibold text-white shadow-sm"><PlusCircle className="size-4" aria-hidden /> Publicar alquiler gratis</Link>
          <Suspense fallback={<NearMePlaceholder label="A menos de 3 km" />}><NearMeButton basePath="/alquileres" label="A menos de 3 km" /></Suspense>
        </div>
      </PageHeader>
      <div className="container-app space-y-4">
        <Suspense><RentalFilters zones={zones} total={result.total} /></Suspense>
        {result.items.length ? (
          <CardGrid>{result.items.map((r) => <RentalCard key={r.id} rental={r} distance={"distance_m" in r ? (r as { distance_m: number }).distance_m : undefined} />)}</CardGrid>
        ) : (
          <EmptyState title="No hay anuncios con estos filtros" description="Prueba a ampliar el precio o cambiar de zona. También puedes activar una alerta próximamente." />
        )}
        <Suspense><RentalAlertForm /></Suspense>
        {pages > 1 ? (
          <nav className="flex items-center justify-center gap-2 pt-2" aria-label="Paginación">
            {result.page > 1 ? <Link href={pageLink(result.page - 1)} className="rounded-full border border-border px-3 py-1.5 text-sm">Anterior</Link> : null}
            <span className="text-sm text-muted-foreground">Página {result.page} de {pages}</span>
            {result.page < pages ? <Link href={pageLink(result.page + 1)} className="rounded-full border border-border px-3 py-1.5 text-sm">Siguiente</Link> : null}
          </nav>
        ) : null}
        <p className="text-xs text-muted-foreground">La plataforma actúa como intermediario/publicador y no garantiza automáticamente la disponibilidad, titularidad ni condiciones de cada inmueble. Los anunciantes son responsables de la información publicada. <Link href="/terminos#alquileres" className="underline">Política de anuncios</Link>.</p>
      </div>
    </>
  );
}
