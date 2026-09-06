import Image from "next/image";
import Link from "next/link";
import { Bathtub as Bath, Bed as BedDouble, House as Home, MapPin, Ruler } from "@phosphor-icons/react/dist/ssr";
import { DemoBadge, FeaturedBadge, SponsoredBadge, VerifiedBadge } from "@/components/common/badges";
import { FavoriteButton } from "@/components/common/favorite-button";
import { formatDistance } from "@/lib/geo";
import { PROPERTY_TYPE_LABELS, RENTAL_TYPE_LABELS, type RentalListing } from "@/lib/schemas";
import { formatDate, timeAgo } from "@/lib/time";
import { cn } from "@/lib/utils";

export function formatPrice(price: number, currency = "EUR") {
  return new Intl.NumberFormat("es-ES", { style: "currency", currency, maximumFractionDigits: 0 }).format(price);
}

export function RentalCard({ rental, distance, className }: { rental: RentalListing; distance?: number; className?: string }) {
  const cover = rental.images.find((i) => i.cover) ?? rental.images[0];
  const zone = rental.district ?? rental.zone_slug ?? rental.city;
  return (
    <article className={cn("group relative flex flex-col overflow-hidden rounded-2xl bg-card ring-1 ring-foreground/[0.07] shadow-sm card-hover", rental.featured && "ring-sun/50", className)}>
      <Link href={`/alquileres/${rental.slug}`} className="absolute inset-0 z-10" aria-label={rental.title} />
      <div className="relative aspect-[4/3] bg-muted">
        {cover ? (
          <Image src={cover.thumbnail_url ?? cover.url} alt="" fill sizes="(max-width: 640px) 80vw, (max-width: 1024px) 45vw, 25vw" className="object-cover transition duration-500 group-hover:scale-[1.03]" />
        ) : (
          <div className="flex h-full items-center justify-center gradient-sand text-sea/50">
            <Home className="size-10" aria-hidden />
          </div>
        )}
        <div className="absolute top-2 left-2 flex flex-wrap gap-1.5">
          {rental.is_demo ? <DemoBadge /> : null}
          {rental.sponsored ? <SponsoredBadge /> : rental.featured ? <FeaturedBadge /> : null}
        </div>
        <div className="absolute top-2 right-2 z-20">
          <FavoriteButton type="rental" id={rental.id} slug={rental.slug} title={rental.title} subtitle={formatPrice(rental.price)} image={cover?.url} size="sm" />
        </div>
        <div className="absolute bottom-2 left-2 rounded-full bg-background/95 px-2.5 py-1 text-sm font-bold text-foreground shadow">
          {formatPrice(rental.price, rental.currency)}
          <span className="text-xs font-medium text-muted-foreground">/mes</span>
        </div>
      </div>
      <div className="flex flex-1 flex-col gap-1.5 p-3">
        <p className="text-xs font-semibold text-sea">
          {PROPERTY_TYPE_LABELS[rental.property_type]}
          {PROPERTY_TYPE_LABELS[rental.property_type] !== RENTAL_TYPE_LABELS[rental.rental_type] ? ` · ${RENTAL_TYPE_LABELS[rental.rental_type]}` : ""}
        </p>
        <h3 className="line-clamp-2 leading-snug font-semibold">{rental.title}</h3>
        <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-muted-foreground">
          {rental.bedrooms !== null ? (
            <span className="inline-flex items-center gap-1">
              <BedDouble className="size-3.5" aria-hidden /> {rental.bedrooms}
            </span>
          ) : null}
          {rental.bathrooms !== null ? (
            <span className="inline-flex items-center gap-1">
              <Bath className="size-3.5" aria-hidden /> {rental.bathrooms}
            </span>
          ) : null}
          {rental.area_m2 !== null ? (
            <span className="inline-flex items-center gap-1">
              <Ruler className="size-3.5" aria-hidden /> {rental.area_m2} m²
            </span>
          ) : null}
        </div>
        <p className="inline-flex items-center gap-1 text-xs text-muted-foreground">
          <MapPin className="size-3.5 shrink-0" aria-hidden /> <span className="truncate">{zone}</span>
          {distance !== undefined ? <span className="ml-auto shrink-0 font-medium text-foreground/70">{formatDistance(distance)}</span> : null}
        </p>
        <div className="mt-auto flex items-center justify-between pt-1 text-[11px] text-muted-foreground">
          <span>{rental.available_from ? `Disponible ${formatDate(rental.available_from)}` : "Disponible ahora"}</span>
          <span>{rental.published_at ? timeAgo(rental.published_at) : ""}</span>
        </div>
        {rental.verified ? <VerifiedBadge label={rental.verification_label === "INMOBILIARIA_VERIFICADA" ? "Inmobiliaria verificada" : rental.verification_label === "ANUNCIANTE_VERIFICADO" ? "Anunciante verificado" : "Verificado"} className="w-fit" /> : null}
      </div>
    </article>
  );
}
