import Image from "next/image";
import Link from "next/link";
import { MapPin } from "@phosphor-icons/react/dist/ssr";
import { CategoryPlaceholder } from "@/components/common/category-placeholder";
import { FeaturedBadge, SponsoredBadge, VerifiedBadge } from "@/components/common/badges";
import { FavoriteButton } from "@/components/common/favorite-button";
import { formatDistance } from "@/lib/geo";
import { PLACE_CATEGORIES, type Place } from "@/lib/schemas";
import { cn } from "@/lib/utils";

export function placeCategoryLabel(slug: string) {
  return PLACE_CATEGORIES.find((c) => c.slug === slug)?.label ?? slug;
}

export function PlaceCard({ place, distance, className }: { place: Place; distance?: number; className?: string }) {
  return (
    <article className={cn("group relative flex flex-col overflow-hidden rounded-2xl bg-card ring-1 ring-foreground/[0.07] shadow-sm card-hover", className)}>
      <Link href={`/lugares/${place.slug}`} className="absolute inset-0 z-10" aria-label={place.name} />
      <div className="relative aspect-[4/3] bg-muted">
        {place.image_url ? (
          <Image src={place.image_url} alt="" title={place.image_credit ?? undefined} fill sizes="(max-width: 640px) 80vw, (max-width: 1024px) 45vw, 25vw" className="object-cover transition duration-500 group-hover:scale-[1.03]" />
        ) : (
          <CategoryPlaceholder category={place.category} seed={place.id} />
        )}
        <div className="absolute top-2 left-2 flex flex-wrap gap-1.5">
          {place.sponsored ? <SponsoredBadge /> : place.featured ? <FeaturedBadge /> : null}
        </div>
        <div className="absolute top-2 right-2 z-20">
          <FavoriteButton type="place" id={place.id} slug={place.slug} title={place.name} subtitle={placeCategoryLabel(place.category)} image={place.image_url} size="sm" />
        </div>
      </div>
      <div className="flex flex-1 flex-col gap-1 p-3">
        <p className="text-xs font-semibold text-sea">
          {placeCategoryLabel(place.category)}
          {place.price_range ? ` · ${place.price_range}` : ""}
        </p>
        <h3 className="line-clamp-2 leading-snug font-semibold">{place.name}</h3>
        <p className="inline-flex items-center gap-1 text-xs text-muted-foreground">
          <MapPin className="size-3.5 shrink-0" aria-hidden />
          <span className="truncate">{place.district ?? place.address ?? "Castelló de la Plana"}</span>
          {distance !== undefined ? <span className="ml-auto shrink-0 font-medium text-foreground/70">{formatDistance(distance)}</span> : null}
        </p>
        {place.verified ? <VerifiedBadge className="mt-1 w-fit" /> : null}
      </div>
    </article>
  );
}
