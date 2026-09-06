import Link from "next/link";
import { ArrowRight, Bus, Map as MapIcon, TramFront } from "lucide-react";
import { FreshnessIndicator } from "@/components/common/badges";
import { EmptyState, Unavailable } from "@/components/common/empty-state";
import { CardRow, Section } from "@/components/common/section";
import { WeatherWidget } from "@/components/common/weather-widget";
import { BeachCard } from "@/components/cards/beach-card";
import { EventCard } from "@/components/cards/event-card";
import { NewsCard } from "@/components/cards/news-card";
import { PlaceCard } from "@/components/cards/place-card";
import { PromotionCard } from "@/components/cards/promotion-card";
import { RentalCard } from "@/components/cards/rental-card";
import { AlertCard, RouteChip } from "@/components/cards/transport-card";
import { getBeaches } from "@/lib/data/beaches";
import { getEventsLastSync, getFreeEvents, getTodayEvents, getWeekEvents, getWeekendEvents } from "@/lib/data/events";
import { getNews, getNewsLastSync } from "@/lib/data/news";
import { getPlaces } from "@/lib/data/places";
import { listActivePromotions } from "@/lib/data/promotions";
import { getLatestRentals } from "@/lib/data/rentals";
import { getRoutes, getTransportAlerts } from "@/lib/data/transport";
import { getWeather } from "@/lib/data/weather";
import { LIMITS } from "@/lib/config";

export async function WeatherSection() {
  const weather = await getWeather();
  return (
    <div className="container-app py-2">
      <WeatherWidget weather={weather} />
    </div>
  );
}

export async function TodayEventsSection() {
  let events;
  let last: string | null = null;
  try {
    [events, last] = await Promise.all([getTodayEvents(8), getEventsLastSync()]);
  } catch {
    return (
      <Section title="Eventos de hoy" href="/eventos">
        <div className="container-app">
          <Unavailable what="Agenda de eventos" source="Castelló Turismo" />
        </div>
      </Section>
    );
  }
  const fallback = events.length === 0 ? await getWeekEvents(8) : [];
  const list = events.length ? events : fallback;
  return (
    <Section title={events.length ? "Eventos de hoy" : "Próximos eventos"} subtitle={events.length ? undefined : "Hoy no hay eventos en la agenda oficial; estos son los próximos"} href="/eventos">
      {list.length ? (
        <CardRow>
          {list.map((e, i) => (
            <EventCard key={e.id} event={e} priority={i === 0} />
          ))}
        </CardRow>
      ) : (
        <div className="container-app">
          <EmptyState title="Sin eventos en la agenda oficial" description="Consulta la agenda completa o vuelve más tarde." />
        </div>
      )}
      <div className="container-app mt-2">
        <FreshnessIndicator date={last} sourceName="Castelló Turismo" sourceUrl="https://castellonturismo.org/agenda/" />
      </div>
    </Section>
  );
}

export async function PromotionsSection() {
  const promos = await listActivePromotions({ limit: LIMITS.homePromotionsMax });
  if (!promos.length) return null;
  return (
    <Section title="Promociones exclusivas" subtitle="Solo en la web: enseña el código o el QR en el local" href="/promociones" linkLabel="Ver todas las promociones">
      <CardRow>
        {promos.map((p) => (
          <PromotionCard key={p.id} promotion={p} />
        ))}
      </CardRow>
    </Section>
  );
}

export async function WeekendSection() {
  const events = await getWeekendEvents(8).catch(() => []);
  if (!events.length) return null;
  return (
    <Section title="Este fin de semana" href="/eventos?when=weekend">
      <CardRow>
        {events.map((e) => (
          <EventCard key={e.id} event={e} compact />
        ))}
      </CardRow>
    </Section>
  );
}

export async function FreePlansSection() {
  const events = await getFreeEvents(8).catch(() => []);
  if (!events.length) return null;
  return (
    <Section title="Planes gratis" subtitle="Actividades gratuitas según la fuente oficial" href="/eventos?free=1">
      <CardRow>
        {events.map((e) => (
          <EventCard key={e.id} event={e} compact />
        ))}
      </CardRow>
    </Section>
  );
}

export async function FeaturedPlacesSection() {
  const featuredRestaurants = await getPlaces({ category: "restaurantes", featured: true, limit: 8 });
  const restaurants = featuredRestaurants.length ? featuredRestaurants : await getPlaces({ category: "restaurantes", limit: 8 });
  const places = restaurants.length ? restaurants : await getPlaces({ featured: true, limit: 8 });
  if (!places.length) return null;
  return (
    <Section title={restaurants.length ? "Restaurantes destacados" : "Lugares imprescindibles"} href={restaurants.length ? "/restaurantes" : "/lugares"}>
      <CardRow>
        {places.map((p) => (
          <PlaceCard key={p.id} place={p} />
        ))}
      </CardRow>
    </Section>
  );
}

export async function LatestRentalsSection() {
  const rentals = await getLatestRentals(8);
  return (
    <Section title="Últimos alquileres" subtitle="Pisos, habitaciones y apartamentos en Castellón" href="/alquileres">
      {rentals.length ? (
        <CardRow>
          {rentals.map((r) => (
            <RentalCard key={r.id} rental={r} />
          ))}
        </CardRow>
      ) : (
        <div className="container-app">
          <EmptyState title="Todavía no hay anuncios publicados">
            <Link href="/publicar-alquiler" className="text-sm font-semibold text-sea underline">
              Publica el primero
            </Link>
          </EmptyState>
        </div>
      )}
    </Section>
  );
}

export async function BeachesSection() {
  const beaches = await getBeaches();
  return (
    <Section title="Playas" subtitle="Pinar, Gurugú y Serradal" href="/playas">
      <CardRow>
        {beaches.map((b) => (
          <BeachCard key={b.id} beach={b} />
        ))}
      </CardRow>
    </Section>
  );
}

export async function GraoSection() {
  const places = await getPlaces({ district: "Grao", limit: 8 });
  if (!places.length) return null;
  return (
    <Section title="Descubre el Grao" subtitle="Puerto, paseo marítimo, planetario y playas" href="/lugares?district=Grao">
      <CardRow>
        {places.map((p) => (
          <PlaceCard key={p.id} place={p} />
        ))}
      </CardRow>
    </Section>
  );
}

export async function TransportSection() {
  const [routes, alerts] = await Promise.all([getRoutes().catch(() => []), getTransportAlerts()]);
  const tram = routes.filter((r) => r.kind === "TRAM");
  const urban = routes.filter((r) => r.kind === "URBANO");
  const inter = routes.filter((r) => r.kind === "INTERURBANO");
  return (
    <Section title="Transporte" subtitle="TRAM, autobús urbano e interurbano con horarios oficiales" href="/transporte">
      <div className="container-app grid gap-3 md:grid-cols-2">
        <div className="rounded-2xl bg-card p-4 ring-1 ring-foreground/10">
          <div className="flex items-center justify-between">
            <h3 className="inline-flex items-center gap-2 font-semibold">
              <TramFront className="size-4 text-coral" aria-hidden /> TRAM de Castelló
            </h3>
            <Link href="/transporte/tram" className="text-xs font-semibold text-sea">
              Ver líneas
            </Link>
          </div>
          <div className="mt-3 flex flex-wrap gap-2">
            {tram.length ? tram.map((r) => (
              <Link key={r.id} href={`/transporte/lineas/${encodeURIComponent(r.id)}`} className="inline-flex items-center gap-2 rounded-full border border-border px-2 py-1 text-xs hover:bg-muted">
                <RouteChip route={r} /> {r.long_name}
              </Link>
            )) : <p className="text-sm text-muted-foreground">Horarios TRAM temporalmente no disponibles.</p>}
          </div>
          <p className="mt-3 inline-flex items-center gap-2 text-xs text-muted-foreground">
            <Bus className="size-3.5" aria-hidden /> {urban.length ? `${urban.length} líneas urbanas` : "Urbano: horarios oficiales pendientes de publicación en abierto"} · {inter.length} interurbanas
          </p>
        </div>
        <div className="space-y-2">
          {alerts.slice(0, 2).map((a) => (
            <AlertCard key={a.id} alert={a} />
          ))}
          {!alerts.length ? (
            <div className="rounded-2xl bg-card p-4 text-sm text-muted-foreground ring-1 ring-foreground/10">Sin avisos de servicio publicados por TUCS o Renfe ahora mismo.</div>
          ) : null}
          <Link href="/transporte" className="inline-flex items-center gap-1 text-sm font-semibold text-sea hover:underline">
            Buscar parada y próximas salidas <ArrowRight className="size-4" aria-hidden />
          </Link>
        </div>
      </div>
    </Section>
  );
}

export async function NewsSection() {
  let news;
  let last: string | null = null;
  try {
    [news, last] = await Promise.all([getNews({ limit: 6, prioritized: true }), getNewsLastSync()]);
  } catch {
    return null;
  }
  if (!news.length) return null;
  return (
    <Section title="Actualidad" subtitle="Noticias oficiales del Ayuntamiento" href="/noticias">
      <CardRow>
        {news.map((n) => (
          <NewsCard key={n.id} news={n} />
        ))}
      </CardRow>
      <div className="container-app mt-2">
        <FreshnessIndicator date={last} sourceName="Ayuntamiento de Castelló" sourceUrl="https://www.castello.es/es/noticies" />
      </div>
    </Section>
  );
}

export function MapCta() {
  return (
    <div className="container-app py-6">
      <Link href="/mapa" className="flex items-center justify-between gap-4 rounded-2xl gradient-sea p-5 text-white shadow-md transition hover:brightness-105">
        <div>
          <p className="text-lg font-semibold">Explora Castellón en el mapa</p>
          <p className="text-sm text-white/80">Restaurantes, playas, monumentos, transporte, eventos, promociones y alquileres cerca de ti.</p>
        </div>
        <MapIcon className="size-10 shrink-0 text-white/80" aria-hidden />
      </Link>
    </div>
  );
}
