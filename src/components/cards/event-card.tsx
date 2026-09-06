import Image from "next/image";
import Link from "next/link";
import { CalendarBlank as CalendarDays, MapPin } from "@phosphor-icons/react/dist/ssr";
import { FreeBadge } from "@/components/common/badges";
import { FavoriteButton } from "@/components/common/favorite-button";
import type { Event } from "@/lib/schemas";
import { formatDate } from "@/lib/time";
import { cn } from "@/lib/utils";

const CATEGORY_LABEL: Record<string, string> = {
  cultura: "Cultura", musica: "Música", teatro: "Teatro", exposiciones: "Exposiciones", fiestas: "Fiestas", deporte: "Deporte",
  familia: "Familia", gastronomia: "Gastronomía", ciencia: "Ciencia", naturaleza: "Naturaleza", formacion: "Formación", otros: "Agenda",
};

export function eventCategoryLabel(c: string) {
  return CATEGORY_LABEL[c] ?? c;
}

export function EventCard({ event, className, compact = false, priority = false }: { event: Event; className?: string; compact?: boolean; priority?: boolean }) {
  const dateLabel = event.end_date && event.end_date !== event.start_date ? `${formatDate(event.start_date)} – ${formatDate(event.end_date)}` : formatDate(event.start_date, "es", { weekday: "long", day: "numeric", month: "long" });
  return (
    <article className={cn("group relative flex flex-col overflow-hidden rounded-2xl bg-card ring-1 ring-foreground/[0.07] shadow-sm card-hover", className)}>
      <Link href={`/eventos/${event.slug}`} className="absolute inset-0 z-10" aria-label={event.title} />
      <div className={cn("relative bg-muted", compact ? "aspect-[16/9]" : "aspect-[4/3]")}>
        {event.image_url ? (
          <Image src={event.image_url} alt="" fill priority={priority} sizes="(max-width: 640px) 80vw, (max-width: 1024px) 45vw, 25vw" className="object-cover transition duration-500 group-hover:scale-[1.03]" />
        ) : (
          <div className="flex h-full items-center justify-center gradient-sea text-white/70">
            <CalendarDays className="size-10" aria-hidden />
          </div>
        )}
        <div className="absolute top-2 left-2 flex gap-1.5">
          <span className="rounded-full bg-background/90 px-2 py-0.5 text-[11px] font-semibold text-foreground backdrop-blur">{eventCategoryLabel(event.category)}</span>
          {event.is_free ? <FreeBadge /> : null}
        </div>
        <div className="absolute top-2 right-2 z-20">
          <FavoriteButton type="event" id={event.id} slug={event.slug} title={event.title} subtitle={dateLabel} image={event.image_url} size="sm" />
        </div>
      </div>
      <div className="flex flex-1 flex-col gap-1.5 p-3">
        <p className="text-xs font-semibold text-sun-ink">{dateLabel}{event.start_time ? ` · ${event.start_time}` : ""}</p>
        <h3 className="line-clamp-2 leading-snug font-semibold">{event.title}</h3>
        {event.venue ? (
          <p className="inline-flex items-center gap-1 text-xs text-muted-foreground">
            <MapPin className="size-3.5 shrink-0" aria-hidden /> <span className="truncate">{event.venue}</span>
          </p>
        ) : null}
      </div>
    </article>
  );
}
