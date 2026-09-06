import Link from "next/link";
import { Bus, MapTrifold as MapIcon, Train as TrainFront, Tram as TramFront } from "@phosphor-icons/react/dist/ssr";
import { getLiveVehicles } from "@/lib/data/realtime";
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
import { RouteChip } from "@/components/cards/transport-card";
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
  const cercanias = routes.find((r) => r.kind === "CERCANIAS");
  const trains = live?.vehicles.filter((v) => v.kind === "CERCANIAS") ?? [];
  return (
    <Section title="Transporte" subtitle="Próximas salidas por parada, trenes en directo y avisos oficiales" href="/transporte" linkLabel="Ver todo el transporte">
      <div className="container-app grid gap-3 md:grid-cols-3">
        <form action="/transporte" method="get" className="rounded-2xl bg-card p-4 ring-1 ring-foreground/[0.07] shadow-sm">
          <h3 className="inline-flex items-center gap-2 font-semibold"><Bus className="size-4 text-sea" aria-hidden /> ¿Cuándo pasa mi bus o TRAM?</h3>
          <p className="mt-1 text-sm text-muted-foreground">Busca tu parada y verás las próximas salidas con cuenta atrás.</p>
          <div className="mt-3 flex gap-2">
            <input type="search" name="q" placeholder="Parada, calle o municipio" aria-label="Buscar parada" className="h-10 min-w-0 flex-1 rounded-full border border-border bg-background px-3 text-sm" />
            <button className="h-10 shrink-0 rounded-full bg-primary px-4 text-sm font-semibold text-primary-foreground">Buscar</button>
          </div>
          <Link href="/transporte" className="mt-2 inline-block text-xs font-semibold text-sea hover:underline">Paradas cerca de mí →</Link>
        </form>
        <div className="rounded-2xl bg-card p-4 ring-1 ring-foreground/[0.07] shadow-sm">
          <div className="flex items-center justify-between">
            <h3 className="inline-flex items-center gap-2 font-semibold"><TramFront className="size-4 text-coral" aria-hidden /> TRAM</h3>
            <Link href="/transporte/tram" className="text-xs font-semibold text-sea">Ver líneas</Link>
          </div>
          <div className="mt-3 flex flex-wrap gap-2">
            {tram.length ? tram.map((r) => (
              <Link key={r.id} href={`/transporte/lineas/${encodeURIComponent(r.id)}`} className="inline-flex items-center gap-2 rounded-full border border-border px-2 py-1 text-xs hover:bg-muted">
                <RouteChip route={r} /> {r.long_name}
              </Link>
            )) : <p className="text-sm text-muted-foreground">Horarios TRAM temporalmente no disponibles.</p>}
          </div>
          {alerts.length ? <p className="mt-3 text-xs text-sun-ink">{alerts.length} aviso{alerts.length > 1 ? "s" : ""} de servicio activos · <Link href="/transporte#en-directo" className="underline">ver</Link></p> : <p className="mt-3 text-xs text-muted-foreground">Sin avisos de servicio ahora mismo.</p>}
        </div>
        <Link href={cercanias ? `/transporte/lineas/${encodeURIComponent(cercanias.id)}` : "/transporte"} className="rounded-2xl bg-[#7b2d8e] p-4 text-white shadow-md transition hover:brightness-110">
          <h3 className="inline-flex items-center gap-2 font-semibold"><TrainFront className="size-4" aria-hidden /> Cercanías C6 en directo</h3>
          <p className="mt-2 text-3xl font-semibold">{trains.length}<span className="ml-1 text-base font-normal text-white/80">{trains.length === 1 ? "tren en circulación" : "trenes en circulación"}</span></p>
          <p className="mt-1 text-sm text-white/85">{trains.length ? trains.slice(0, 2).map((t) => `${t.headsign ? `→ ${t.headsign}` : "C6"}${t.stop_name ? ` (${t.stop_name})` : ""}`).join(" · ") : "Posición de los trenes publicada por Renfe. Ahora no hay ninguno en la línea."}</p>
          <p className="mt-3 text-xs font-semibold text-white/90">Ver mapa en directo →</p>
        </Link>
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
