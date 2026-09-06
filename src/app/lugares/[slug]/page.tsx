import Image from "next/image";
import Link from "next/link";
import { notFound } from "next/navigation";
import { At as AtSign, Clock, Globe, MapPin, NavigationArrow as Navigation, Phone } from "@phosphor-icons/react/dist/ssr";
import { FeaturedBadge, FreshnessIndicator, SponsoredBadge, VerifiedBadge } from "@/components/common/badges";
import { CategoryPlaceholder } from "@/components/common/category-placeholder";
import { FavoriteButton } from "@/components/common/favorite-button";
import { ShareButton } from "@/components/common/share-button";
import { CardRow, Section } from "@/components/common/section";
import { PlaceCard, placeCategoryLabel } from "@/components/cards/place-card";
import { PromotionCard } from "@/components/cards/promotion-card";
import { StopCard } from "@/components/cards/transport-card";
import { TrackedLink } from "@/components/common/tracked-link";
import { MapViewLazy } from "@/components/map/map-view-lazy";
import { track } from "@/lib/data/analytics";
import { getPlaceBySlug, getPlacesNearby } from "@/lib/data/places";
import { getPromotionsNear } from "@/lib/data/promotions";
import { getStopsNear } from "@/lib/data/transport";
import { breadcrumbJsonLd, JsonLdScript, placeJsonLd } from "@/lib/seo/jsonld";
import { buildMetadata } from "@/lib/seo/metadata";

export async function generateMetadata({ params }: PageProps<"/lugares/[slug]">) {
  const { slug } = await params;
  const place = await getPlaceBySlug(slug);
  if (!place) return buildMetadata({ title: "Lugar no encontrado", description: "", path: `/lugares/${slug}`, noIndex: true });
  return buildMetadata({ title: `${place.name} — ${placeCategoryLabel(place.category)} en Castellón`, description: place.description ?? `${place.name}, ${placeCategoryLabel(place.category).toLowerCase()} en ${place.district ?? "Castelló de la Plana"}. Dirección, horarios, contacto y cómo llegar.`, path: `/lugares/${place.slug}`, image: place.image_url });
}

export default async function PlaceDetailPage({ params }: PageProps<"/lugares/[slug]">) {
  const { slug } = await params;
  const place = await getPlaceBySlug(slug);
  if (!place) notFound();
  void track("place_view", { entity_type: "place", entity_id: place.id, business_id: place.business_id });
  const hasCoords = place.latitude !== null && place.longitude !== null;
  const center = hasCoords ? { latitude: place.latitude!, longitude: place.longitude! } : null;
  const [nearby, promos, stops] = await Promise.all([
    center ? getPlacesNearby({ lat: center.latitude, lng: center.longitude, radius: 800, limit: 9 }).then((l) => l.filter((p) => p.id !== place.id).slice(0, 8)) : Promise.resolve([]),
    center ? getPromotionsNear(center, 500, 3) : Promise.resolve([]),
    center ? getStopsNear(center, 400, 4).catch(() => []) : Promise.resolve([]),
  ]);
  const hours = place.opening_hours ? Object.entries(place.opening_hours) : [];

  return (
    <article>
      <JsonLdScript data={[placeJsonLd(place), breadcrumbJsonLd([{ name: "Inicio", href: "/" }, { name: "Lugares", href: "/lugares" }, { name: placeCategoryLabel(place.category), href: `/lugares?category=${place.category}` }, { name: place.name, href: `/lugares/${place.slug}` }])]} />
      <div className="container-app pt-4 text-xs text-muted-foreground">
        <Link href="/lugares" className="hover:underline">Lugares</Link> / <Link href={`/lugares?category=${place.category}`} className="hover:underline">{placeCategoryLabel(place.category)}</Link>
      </div>
      <div className="container-app mt-3 grid gap-6 lg:grid-cols-[1.4fr_1fr]">
        <div className="min-w-0">
          <div className="relative aspect-[16/9] overflow-hidden rounded-2xl bg-muted">
            {place.image_url ? <Image src={place.image_url} alt={place.name} fill priority sizes="(max-width: 1024px) 100vw, 60vw" className="object-cover" /> : <CategoryPlaceholder category={place.category} iconClassName="size-16" />}
            <div className="absolute top-3 left-3 flex gap-1.5">{place.sponsored ? <SponsoredBadge /> : place.featured ? <FeaturedBadge /> : null}</div>
          </div>
          {place.image_url && place.image_credit ? (
            <p className="mt-1 text-right text-[11px] text-muted-foreground">
              Foto: {place.image_credit_url ? <a href={place.image_credit_url} target="_blank" rel="noopener noreferrer" className="underline">{place.image_credit}</a> : place.image_credit}
            </p>
          ) : null}
          <p className="mt-4 text-xs font-semibold tracking-widest text-sea uppercase">{placeCategoryLabel(place.category)}{place.subcategory ? ` · ${place.subcategory}` : ""}</p>
          <h1 className="mt-1 text-2xl font-semibold text-balance sm:text-3xl">{place.name}</h1>
          <div className="mt-3 flex flex-wrap gap-2">
            {place.verified ? <VerifiedBadge /> : null}
            <FavoriteButton type="place" id={place.id} slug={place.slug} title={place.name} subtitle={placeCategoryLabel(place.category)} image={place.image_url} showLabel />
            <ShareButton title={place.name} />
          </div>
          {place.description ? <p className="mt-5 text-[15px] leading-relaxed">{place.description}</p> : null}
          <FreshnessIndicator className="mt-4" date={place.source_last_updated ?? place.updated_at} sourceName={place.source_name} sourceUrl={place.source_url} />
        </div>
        <aside className="min-w-0 space-y-4">
          <div className="rounded-2xl bg-card p-4 ring-1 ring-foreground/[0.07] shadow-sm">
            <dl className="space-y-3 text-sm">
              {place.address || place.district ? (
                <div className="flex gap-3">
                  <MapPin className="mt-0.5 size-4 shrink-0 text-sea" aria-hidden />
                  <div>
                    <dt className="text-xs text-muted-foreground">Dirección</dt>
                    <dd className="font-medium">{place.address ?? place.district}{place.postal_code ? `, ${place.postal_code}` : ""}</dd>
                    {place.district && place.address ? <dd className="text-muted-foreground">{place.district}</dd> : null}
                  </div>
                </div>
              ) : null}
              {hours.length ? (
                <div className="flex gap-3">
                  <Clock className="mt-0.5 size-4 shrink-0 text-sea" aria-hidden />
                  <div>
                    <dt className="text-xs text-muted-foreground">Horario</dt>
                    {hours.map(([d, h]) => (
                      <dd key={d} className="font-medium"><span className="capitalize">{d}</span>: {h}</dd>
                    ))}
                  </div>
                </div>
              ) : null}
              {place.price_range ? <div className="flex gap-3"><span className="w-4 text-center text-sea">€</span><div><dt className="text-xs text-muted-foreground">Precio</dt><dd className="font-medium">{place.price_range}</dd></div></div> : null}
            </dl>
            <div className="mt-4 grid grid-cols-2 gap-2">
              {place.phone ? <TrackedLink event="phone_click" entity={{ type: "place", id: place.id, business_id: place.business_id }} href={`tel:`} className="inline-flex h-10 items-center justify-center gap-1.5 rounded-full bg-primary text-sm font-semibold text-primary-foreground"><Phone className="size-4" aria-hidden /> Llamar</TrackedLink> : null}
              {place.website ? <TrackedLink event="website_click" entity={{ type: "place", id: place.id, business_id: place.business_id }} href={place.website} target="_blank" rel="noopener noreferrer nofollow" className="inline-flex h-10 items-center justify-center gap-1.5 rounded-full border border-border text-sm font-semibold hover:bg-muted"><Globe className="size-4" aria-hidden /> Web</TrackedLink> : null}
              {place.instagram ? <a href={place.instagram} target="_blank" rel="noopener noreferrer nofollow" className="inline-flex h-10 items-center justify-center gap-1.5 rounded-full border border-border text-sm font-semibold hover:bg-muted"><AtSign className="size-4" aria-hidden /> Instagram</a> : null}
              {hasCoords ? <TrackedLink event="directions_click" entity={{ type: "place", id: place.id, business_id: place.business_id }} href={`https://www.openstreetmap.org/directions?to=,`} target="_blank" rel="noopener noreferrer" className="inline-flex h-10 items-center justify-center gap-1.5 rounded-full border border-border text-sm font-semibold hover:bg-muted"><Navigation className="size-4" aria-hidden /> Cómo llegar</TrackedLink> : null}
            </div>
          </div>
          {hasCoords ? <MapViewLazy markers={[{ id: place.id, latitude: place.latitude!, longitude: place.longitude!, title: place.name, subtitle: place.address, category: place.category }]} className="h-56" cluster={false} showUserLocation={false} /> : null}
          {promos.length ? (
            <div>
              <h2 className="mb-2 text-sm font-semibold">Promociones a menos de 500 m</h2>
              <div className="grid gap-3">{promos.map((p) => <PromotionCard key={p.id} promotion={p} distance={p.distance_m} />)}</div>
            </div>
          ) : null}
          {stops.length ? (
            <div>
              <h2 className="mb-2 text-sm font-semibold">Paradas cercanas</h2>
              <div className="grid grid-cols-1 gap-2">{stops.map((s) => <StopCard key={s.id} stop={s} distance={s.distance_m} />)}</div>
            </div>
          ) : null}
          {!place.business_id ? (
            <div className="rounded-2xl border border-dashed border-border p-3 text-sm">
              <p className="font-medium">¿Es tu negocio?</p>
              <p className="text-xs text-muted-foreground">Reclama la ficha gratis para corregir datos, añadir foto y horario y publicar promociones exclusivas web.</p>
              <Link href={`/negocios?place=${place.slug}#buscar`} className="mt-2 inline-flex h-9 items-center rounded-full bg-primary px-4 text-xs font-semibold text-primary-foreground">Reclamar esta ficha</Link>
            </div>
          ) : null}
        </aside>
      </div>
      {nearby.length ? (
        <Section title="Cerca de aquí" href={hasCoords ? `/lugares?lat=${place.latitude}&lng=${place.longitude}` : "/lugares"}>
          <CardRow>{nearby.map((p) => <PlaceCard key={p.id} place={p} distance={p.distance_m} />)}</CardRow>
        </Section>
      ) : null}
    </article>
  );
}
