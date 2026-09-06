import Image from "next/image";
import Link from "next/link";
import { notFound } from "next/navigation";
import { CalendarBlank as CalendarDays, Clock, ArrowSquareOut as ExternalLink, MapPin, NavigationArrow as Navigation, Ticket } from "@phosphor-icons/react/dist/ssr";
import { FreeBadge, FreshnessIndicator } from "@/components/common/badges";
import { FavoriteButton } from "@/components/common/favorite-button";
import { ShareButton } from "@/components/common/share-button";
import { CardRow, Section } from "@/components/common/section";
import { EventCard, eventCategoryLabel } from "@/components/cards/event-card";
import { PromotionCard } from "@/components/cards/promotion-card";
import { MapViewLazy } from "@/components/map/map-view-lazy";
import { track } from "@/lib/data/analytics";
import { getEventBySlug, getEvents } from "@/lib/data/events";
import { getPromotionsNear } from "@/lib/data/promotions";
import { breadcrumbJsonLd, eventJsonLd, JsonLdScript } from "@/lib/seo/jsonld";
import { buildMetadata } from "@/lib/seo/metadata";
import { formatDate } from "@/lib/time";

export async function generateMetadata({ params }: PageProps<"/eventos/[slug]">) {
  const { slug } = await params;
  const event = await getEventBySlug(slug);
  if (!event) return buildMetadata({ title: "Evento no encontrado", description: "", path: `/eventos/${slug}`, noIndex: true });
  return buildMetadata({
    title: `${event.title} — ${formatDate(event.start_date, "es", { day: "numeric", month: "long" })}`,
    description: event.short_description ?? `${event.title} en ${event.venue ?? "Castellón"} el ${formatDate(event.start_date, "es", { weekday: "long", day: "numeric", month: "long" })}.`,
    path: `/eventos/${event.slug}`,
    image: event.image_url,
    type: "article",
  });
}

export default async function EventDetailPage({ params }: PageProps<"/eventos/[slug]">) {
  const { slug } = await params;
  const event = await getEventBySlug(slug);
  if (!event) notFound();
  void track("event_view", { entity_type: "event", entity_id: event.id });
  const [related, promos] = await Promise.all([
    getEvents({ category: event.category, limit: 9 }).then((l) => l.filter((e) => e.id !== event.id).slice(0, 8)).catch(() => []),
    event.latitude !== null && event.longitude !== null ? getPromotionsNear({ latitude: event.latitude, longitude: event.longitude }, 600, 3) : Promise.resolve([]),
  ]);
  const dateLabel = event.end_date && event.end_date !== event.start_date ? `Del ${formatDate(event.start_date, "es", { day: "numeric", month: "long" })} al ${formatDate(event.end_date, "es", { day: "numeric", month: "long", year: "numeric" })}` : formatDate(event.start_date, "es", { weekday: "long", day: "numeric", month: "long", year: "numeric" });
  const mapsUrl = event.latitude !== null && event.longitude !== null ? `https://www.openstreetmap.org/directions?to=${event.latitude},${event.longitude}` : null;

  return (
    <article>
      <JsonLdScript data={[eventJsonLd(event), breadcrumbJsonLd([{ name: "Inicio", href: "/" }, { name: "Eventos", href: "/eventos" }, { name: event.title, href: `/eventos/${event.slug}` }])]} />
      <div className="container-app pt-4">
        <nav className="text-xs text-muted-foreground" aria-label="Migas de pan">
          <Link href="/eventos" className="hover:underline">Eventos</Link> / {eventCategoryLabel(event.category)}
        </nav>
      </div>
      <div className="container-app mt-3 grid gap-6 lg:grid-cols-[1.4fr_1fr]">
        <div className="min-w-0">
          <div className="relative aspect-[16/9] overflow-hidden rounded-2xl bg-muted">
            {event.image_url ? <Image src={event.image_url} alt={event.title} fill priority sizes="(max-width: 1024px) 100vw, 60vw" className="object-cover" /> : <div className="flex h-full items-center justify-center gradient-sea text-white/70"><CalendarDays className="size-16" aria-hidden /></div>}
            <div className="absolute top-3 left-3 flex gap-1.5">
              <span className="rounded-full bg-background/90 px-2.5 py-1 text-xs font-semibold backdrop-blur">{eventCategoryLabel(event.category)}</span>
              {event.is_free ? <FreeBadge /> : null}
            </div>
          </div>
          <h1 className="mt-4 text-2xl font-semibold text-balance sm:text-3xl">{event.title}</h1>
          <div className="mt-3 flex flex-wrap gap-2">
            <FavoriteButton type="event" id={event.id} slug={event.slug} title={event.title} subtitle={dateLabel} image={event.image_url} showLabel />
            <ShareButton title={event.title} text={event.short_description ?? undefined} />
          </div>
          {event.description ? <div className="prose prose-neutral mt-6 max-w-none text-[15px] leading-relaxed whitespace-pre-line">{event.description}</div> : null}
          <p className="mt-6 text-sm text-muted-foreground">
            Información procedente de la fuente oficial. Consulta posibles cambios en{" "}
            <a href={event.source_url ?? "#"} target="_blank" rel="noopener noreferrer" className="font-medium text-sea underline">
              {event.source_name} <ExternalLink className="inline size-3" aria-hidden />
            </a>
            .
          </p>
          <FreshnessIndicator className="mt-2" date={event.scraped_at} sourceName={event.source_name} sourceUrl={event.source_url} />
        </div>
        <aside className="min-w-0 space-y-4">
          <div className="rounded-2xl bg-card p-4 ring-1 ring-foreground/[0.07] shadow-sm">
            <dl className="space-y-3 text-sm">
              <div className="flex gap-3">
                <CalendarDays className="mt-0.5 size-4 shrink-0 text-sun-ink" aria-hidden />
                <div>
                  <dt className="text-xs text-muted-foreground">Fecha</dt>
                  <dd className="font-medium capitalize">{dateLabel}</dd>
                </div>
              </div>
              {event.start_time ? (
                <div className="flex gap-3">
                  <Clock className="mt-0.5 size-4 shrink-0 text-sun-ink" aria-hidden />
                  <div>
                    <dt className="text-xs text-muted-foreground">Hora</dt>
                    <dd className="font-medium">{event.start_time}{event.end_time ? ` – ${event.end_time}` : ""}</dd>
                  </div>
                </div>
              ) : null}
              {event.venue || event.address ? (
                <div className="flex gap-3">
                  <MapPin className="mt-0.5 size-4 shrink-0 text-sun-ink" aria-hidden />
                  <div>
                    <dt className="text-xs text-muted-foreground">Lugar</dt>
                    <dd className="font-medium">{event.venue}</dd>
                    {event.address ? <dd className="text-muted-foreground">{event.address}</dd> : null}
                  </div>
                </div>
              ) : null}
              <div className="flex gap-3">
                <Ticket className="mt-0.5 size-4 shrink-0 text-sun-ink" aria-hidden />
                <div>
                  <dt className="text-xs text-muted-foreground">Precio</dt>
                  <dd className="font-medium">{event.is_free ? "Gratis" : event.price ?? "Consultar en la fuente"}</dd>
                </div>
              </div>
            </dl>
            <div className="mt-4 flex flex-col gap-2">
              {event.ticket_url ? (
                <a href={event.ticket_url} target="_blank" rel="noopener noreferrer" className="inline-flex h-10 items-center justify-center rounded-full bg-primary text-sm font-semibold text-primary-foreground">
                  Entradas
                </a>
              ) : null}
              {mapsUrl ? (
                <a href={mapsUrl} target="_blank" rel="noopener noreferrer" className="inline-flex h-10 items-center justify-center gap-1.5 rounded-full border border-border text-sm font-semibold hover:bg-muted">
                  <Navigation className="size-4" aria-hidden /> Cómo llegar
                </a>
              ) : null}
            </div>
          </div>
          {event.latitude !== null && event.longitude !== null ? (
            <MapViewLazy markers={[{ id: event.id, latitude: event.latitude, longitude: event.longitude, title: event.title, subtitle: event.venue, category: "eventos" }]} className="h-56" cluster={false} showUserLocation={false} />
          ) : null}
          {promos.length ? (
            <div>
              <h2 className="mb-2 text-sm font-semibold">Promociones cerca</h2>
              <div className="grid gap-3">
                {promos.map((p) => (
                  <PromotionCard key={p.id} promotion={p} distance={p.distance_m} />
                ))}
              </div>
            </div>
          ) : null}
        </aside>
      </div>
      {related.length ? (
        <Section title="Más eventos similares" href={`/eventos?category=${event.category}`}>
          <CardRow>
            {related.map((e) => (
              <EventCard key={e.id} event={e} compact />
            ))}
          </CardRow>
        </Section>
      ) : null}
    </article>
  );
}
