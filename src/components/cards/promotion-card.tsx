import Image from "next/image";
import Link from "next/link";
import { CalendarCheck as CalendarClock, MapPin, Tag } from "@phosphor-icons/react/dist/ssr";
import { DemoBadge, SponsoredBadge, WebExclusiveBadge } from "@/components/common/badges";
import { FavoriteButton } from "@/components/common/favorite-button";
import { formatDistance } from "@/lib/geo";
import { describeDiscount, type Promotion } from "@/lib/schemas";
import { formatDate } from "@/lib/time";
import { cn } from "@/lib/utils";

export function PromotionCard({ promotion, distance, className }: { promotion: Promotion; distance?: number; className?: string }) {
  const offer = describeDiscount(promotion);
  return (
    <article className={cn("group relative flex flex-col overflow-hidden rounded-2xl bg-card ring-1 ring-foreground/[0.07] shadow-sm card-hover", className)}>
      <Link href={`/promociones/${promotion.slug}`} className="absolute inset-0 z-10" aria-label={promotion.title} />
      <div className="relative aspect-[16/10] bg-muted">
        {promotion.image_url ? (
          <Image src={promotion.image_url} alt="" fill sizes="(max-width: 640px) 80vw, (max-width: 1024px) 45vw, 25vw" className="object-cover transition duration-500 group-hover:scale-[1.03]" />
        ) : (
          <div className="flex h-full flex-col items-center justify-center gradient-sun text-white">
            <Tag className="size-8" aria-hidden />
            <p className="mt-1 px-4 text-center text-lg font-bold">{offer}</p>
          </div>
        )}
        <div className="absolute top-2 left-2 flex flex-wrap gap-1.5">
          {promotion.web_exclusive ? <WebExclusiveBadge /> : null}
          {promotion.sponsored ? <SponsoredBadge /> : null}
          {promotion.is_demo ? <DemoBadge /> : null}
        </div>
        <div className="absolute top-2 right-2 z-20">
          <FavoriteButton type="promotion" id={promotion.id} slug={promotion.slug} title={promotion.title} subtitle={promotion.business_name} image={promotion.image_url} size="sm" />
        </div>
      </div>
      <div className="flex flex-1 flex-col gap-1.5 p-3">
        <p className="text-xs font-semibold text-sun-ink">{promotion.business_name}</p>
        <h3 className="line-clamp-2 leading-snug font-semibold">{offer}</h3>
        <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-muted-foreground">
          {promotion.end_at ? (
            <span className="inline-flex items-center gap-1">
              <CalendarClock className="size-3.5" aria-hidden /> Hasta {formatDate(promotion.end_at)}
            </span>
          ) : null}
          {promotion.district ? (
            <span className="inline-flex items-center gap-1">
              <MapPin className="size-3.5" aria-hidden /> {promotion.district}
            </span>
          ) : null}
          {distance !== undefined ? <span className="font-medium text-foreground/70">a {formatDistance(distance)}</span> : null}
        </div>
        <span className="mt-auto pt-1 text-sm font-semibold text-sea">Ver promoción →</span>
      </div>
    </article>
  );
}
