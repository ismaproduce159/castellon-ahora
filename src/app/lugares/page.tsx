import Link from "next/link";
import { Suspense } from "react";
import { EmptyState } from "@/components/common/empty-state";
import { NearMeButton, NearMePlaceholder } from "@/components/common/near-me-button";
import { CardGrid, PageHeader } from "@/components/common/section";
import { PlaceCard } from "@/components/cards/place-card";
import { getDistricts, getPlaces, getPlacesNearby } from "@/lib/data/places";
import { NearbyQuerySchema, PLACE_CATEGORIES, PlaceCategory } from "@/lib/schemas";
import { breadcrumbJsonLd, JsonLdScript } from "@/lib/seo/jsonld";
import { buildMetadata } from "@/lib/seo/metadata";
import { cn } from "@/lib/utils";

export const metadata = buildMetadata({
  title: "Lugares y directorio local de Castellón",
  description: "Directorio de Castelló de la Plana: restaurantes, cafeterías, monumentos, museos, parques, playas, ocio y servicios con mapa y filtros por zona.",
  path: "/lugares",
});

export default async function PlacesPage({ searchParams }: PageProps<"/lugares">) {
  const sp = await searchParams;
  const category = PlaceCategory.safeParse(sp.category).data;
  const district = typeof sp.district === "string" ? sp.district : undefined;
  const near = NearbyQuerySchema.safeParse({ lat: sp.lat, lng: sp.lng, radius: 1000, category, limit: 60 });
  const [places, districts] = await Promise.all([near.success ? getPlacesNearby(near.data) : getPlaces({ category, district, limit: 120 }), getDistricts()]);
  const link = (p: Record<string, string | undefined>) => {
    const q = new URLSearchParams();
    for (const [k, v] of Object.entries({ category, district, lat: sp.lat as string | undefined, lng: sp.lng as string | undefined, ...p })) if (v) q.set(k, v);
    const s = q.toString();
    return `/lugares${s ? `?${s}` : ""}`;
  };
  const groups = [...new Set(PLACE_CATEGORIES.map((c) => c.group))];
  return (
    <>
      <JsonLdScript data={breadcrumbJsonLd([{ name: "Inicio", href: "/" }, { name: "Lugares", href: "/lugares" }])} />
      <PageHeader eyebrow="Directorio" title={category ? PLACE_CATEGORIES.find((c) => c.slug === category)?.label ?? "Lugares" : "Lugares de Castellón"} subtitle="Restaurantes, cultura, playas, parques, ocio y servicios. Coordenadas de OpenStreetMap y fuentes oficiales.">
        <div className="flex flex-wrap items-center gap-2">
          <Suspense fallback={<NearMePlaceholder />}>
            <NearMeButton basePath="/lugares" />
          </Suspense>
          <Link href="/mapa" className="inline-flex h-9 items-center rounded-full border border-border bg-card px-3 text-sm font-medium hover:bg-muted">
            Ver en mapa
          </Link>
          <select
            aria-label="Zona"
            defaultValue={district ?? ""}
            className="h-9 rounded-full border border-border bg-card px-3 text-sm"
            // Navegación sin JS de cliente: formulario GET
            form="district-form"
            name="district"
          >
            <option value="">Todas las zonas</option>
            {districts.map((d) => (
              <option key={d} value={d}>{d}</option>
            ))}
          </select>
          <form id="district-form" action="/lugares" method="get" className="contents">
            {category ? <input type="hidden" name="category" value={category} /> : null}
            <button type="submit" className="h-9 rounded-full bg-muted px-3 text-sm font-medium hover:bg-muted/70">Filtrar</button>
          </form>
        </div>
        <div className="mt-3 space-y-2">
          {groups.map((g) => (
            <div key={g} className="-mx-4 flex gap-2 overflow-x-auto px-4 scrollbar-none sm:mx-0 sm:flex-wrap sm:px-0">
              {PLACE_CATEGORIES.filter((c) => c.group === g).map((c) => (
                <Link key={c.slug} href={link({ category: category === c.slug ? undefined : c.slug })} className={cn("shrink-0 rounded-full px-3 py-1 text-xs font-medium", category === c.slug ? "bg-foreground text-background" : "bg-muted hover:bg-muted/70")}>
                  {c.label}
                </Link>
              ))}
            </div>
          ))}
        </div>
      </PageHeader>
      <div className="container-app">
        {places.length === 0 ? (
          <EmptyState title="Todavía no hay lugares en esta categoría" description="El directorio crece con negocios verificados y contenido curado. ¿Tienes un negocio? Reclama tu ficha en /negocios." />
        ) : (
          <CardGrid>
            {places.map((p) => (
              <PlaceCard key={p.id} place={p} distance={"distance_m" in p ? (p as { distance_m: number }).distance_m : undefined} />
            ))}
          </CardGrid>
        )}
      </div>
    </>
  );
}
