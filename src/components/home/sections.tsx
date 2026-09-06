import Link from "next/link";
import { Bus, MapTrifold as MapIcon, Train as TrainFront, Tram as TramFront } from "@phosphor-icons/react/dist/ssr";
import { getLiveVehicles } from "@/lib/data/realtime";
import { ModeCard } from "@/components/transport/mode-card";
import { TRANSPORT_PHOTOS } from "@/content/transport-media";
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
  const [routes, alerts, live] = await Promise.all([getRoutes().catch(() => []), getTransportAlerts(), getLiveVehicles().catch(() => null)]);
  const tram = routes.filter((r) => r.kind === "TRAM");
  const urban = routes.filter((r) => r.kind === "URBANO");
  const cercanias = routes.find((r) => r.kind === "CERCANIAS");
  const trains = live?.vehicles.filter((v) => v.kind === "CERCANIAS") ?? [];
  return (
    <Section title="Transporte" subtitle="¿Cuándo pasa? Busca tu parada o tu dirección" href="/transporte" linkLabel="Todo el transporte">
      <div className="container-app space-y-4">
        <form action="/transporte" method="get" className="flex gap-2">
          <input type="search" name="q" placeholder="Tu parada, calle o dirección" aria-label="Buscar parada" className="h-11 min-w-0 flex-1 rounded-full border border-border bg-card px-4 text-sm shadow-sm" />
          <button className="btn btn-primary">Ver salidas</button>
        </form>
        <div className="-mx-4 flex snap-x gap-3 overflow-x-auto px-4 pb-1 scrollbar-none sm:mx-0 sm:grid sm:grid-cols-3 sm:overflow-visible sm:px-0 [&>*]:w-[76vw] [&>*]:shrink-0 [&>*]:snap-start sm:[&>*]:w-auto">
          <ModeCard compact href="/transporte/autobuses" photo={TRANSPORT_PHOTOS.bus} title="Autobús urbano" meta={urban.length ? `${urban.length} líneas TUCS` : "TUCS"} badge="Tiempo real · tucs.es" />
          <ModeCard compact href="/transporte/tram" photo={TRANSPORT_PHOTOS.tram} title="TRAM" meta={tram.length ? tram.map((r) => r.short_name).join(" · ") : "UJI – Grau – Platja"} />
          <ModeCard compact href={cercanias ? `/transporte/lineas/${encodeURIComponent(cercanias.id)}` : "/transporte"} photo={TRANSPORT_PHOTOS.tren} title="Cercanías C6" meta="Castelló – València" badge={trains.length ? `${trains.length} ${trains.length === 1 ? "tren" : "trenes"} en directo` : "Tiempo real · Renfe"} />
        </div>
        {alerts.length ? <p className="text-xs text-sun-ink">{alerts.length} aviso{alerts.length > 1 ? "s" : ""} de servicio activos · <Link href="/transporte#en-directo" className="underline">ver</Link></p> : null}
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
