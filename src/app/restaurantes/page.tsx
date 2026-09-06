import Link from "next/link";
import { Suspense } from "react";
import { EmptyState } from "@/components/common/empty-state";
import { NearMeButton, NearMePlaceholder } from "@/components/common/near-me-button";
import { CardGrid, CardRow, PageHeader, Section } from "@/components/common/section";
import { PlaceCard } from "@/components/cards/place-card";
import { PromotionCard } from "@/components/cards/promotion-card";
import { getPlaces, getPlacesNearby } from "@/lib/data/places";
import { listActivePromotions } from "@/lib/data/promotions";
import { NearbyQuerySchema, PlaceCategory } from "@/lib/schemas";
import { breadcrumbJsonLd, JsonLdScript } from "@/lib/seo/jsonld";
import { buildMetadata } from "@/lib/seo/metadata";
import { cn } from "@/lib/utils";

export const metadata = buildMetadata({
  title: "Restaurantes en Castellón: dónde comer hoy",
  description: "Dónde comer en Castelló de la Plana y el Grao: restaurantes, arroces, tapas, sushi y cafeterías, con promociones exclusivas y búsqueda cerca de ti.",
  path: "/restaurantes",
});

const FOOD = ["restaurantes", "arroces", "tapas", "sushi", "cafeterias", "bares", "beach-clubs"] as const;
const LABELS: Record<(typeof FOOD)[number], string> = { restaurantes: "Restaurantes", arroces: "Arroces", tapas: "Tapas", sushi: "Sushi", cafeterias: "Cafeterías", bares: "Bares", "beach-clubs": "Beach clubs" };

export default async function RestaurantsPage({ searchParams }: PageProps<"/restaurantes">) {
  const sp = await searchParams;
  const parsed = PlaceCategory.safeParse(sp.category);
  const category = parsed.success && (FOOD as readonly string[]).includes(parsed.data) ? parsed.data : undefined;
  const near = NearbyQuerySchema.safeParse({ lat: sp.lat, lng: sp.lng, radius: 1000, category: category ?? "restaurantes", limit: 60 });
  const [places, promos] = await Promise.all([
    near.success ? getPlacesNearby(near.data) : category ? getPlaces({ category, limit: 120 }) : Promise.all(FOOD.map((c) => getPlaces({ category: c, limit: 40 }))).then((l) => l.flat()),
    listActivePromotions({ category: "restaurantes", limit: 8 }),
  ]);
  return (
    <>
      <JsonLdScript data={breadcrumbJsonLd([{ name: "Inicio", href: "/" }, { name: "Restaurantes", href: "/restaurantes" }])} />
      <PageHeader eyebrow="Gastronomía" title="Dónde comer en Castellón" subtitle="Restaurantes, arroces, tapas y cafeterías en el centro, el Grao y la playa. A menos de 1 km con «Cerca de mí».">
        <div className="flex flex-wrap items-center gap-2">
          <Suspense fallback={<NearMePlaceholder />}><NearMeButton basePath="/restaurantes" /></Suspense>
          {FOOD.map((c) => (
            <Link key={c} href={category === c ? "/restaurantes" : `/restaurantes?category=${c}`} className={cn("rounded-full px-3 py-1.5 text-sm font-medium", category === c ? "bg-foreground text-background" : "bg-muted hover:bg-muted/70")}>
              {LABELS[c]}
            </Link>
          ))}
        </div>
      </PageHeader>
      {promos.length ? (
        <Section title="Promociones en restaurantes" subtitle="Exclusivas de la web" href="/promociones" className="pt-0">
          <CardRow>{promos.map((p) => <PromotionCard key={p.id} promotion={p} />)}</CardRow>
        </Section>
      ) : null}
      <div className="container-app">
        {places.length === 0 ? (
          <EmptyState title="Todavía no hay restaurantes en el directorio" description="El directorio gastronómico se nutre de negocios que reclaman su ficha y de contenido verificado; no hacemos scraping masivo de otros directorios.">
            <Link href="/negocios" className="text-sm font-semibold text-sea underline">Añade tu restaurante</Link>
          </EmptyState>
        ) : (
          <CardGrid>{places.map((p) => <PlaceCard key={p.id} place={p} distance={"distance_m" in p ? (p as { distance_m: number }).distance_m : undefined} />)}</CardGrid>
        )}
      </div>
    </>
  );
}
