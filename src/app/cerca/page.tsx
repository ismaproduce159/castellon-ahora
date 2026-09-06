import Link from "next/link";
import { Bus, CalendarBlank, ForkKnife, MapPin, NavigationArrow, Tag, Umbrella } from "@phosphor-icons/react/dist/ssr";
import { EventCard } from "@/components/cards/event-card";
import { PlaceCard } from "@/components/cards/place-card";
import { PromotionCard } from "@/components/cards/promotion-card";
import { StopCard } from "@/components/cards/transport-card";
import { CardGrid, PageHeader } from "@/components/common/section";
import { MapViewLazy } from "@/components/map/map-view-lazy";
import { LiveDepartures } from "@/components/transport/live-departures";
import { getBeaches } from "@/lib/data/beaches";
import { getEventsNear } from "@/lib/data/events";
import { getPlacesNearby } from "@/lib/data/places";
import { getPromotionsNear } from "@/lib/data/promotions";
import { applyRealtime } from "@/lib/data/realtime";
import { getDepartures, getStopsNear } from "@/lib/data/transport";
import { distanceMeters, formatDistance } from "@/lib/geo";
import { buildMetadata } from "@/lib/seo/metadata";

export const metadata = buildMetadata({ title: "Qué hay cerca de esta dirección", description: "Paradas con próximas salidas, sitios para comer, eventos, promociones y playas alrededor de una dirección de Castelló.", path: "/cerca", noIndex: true });

/** «Alrededor de tu dirección»: el destino de una dirección elegida en el buscador (estilo Google). */
export default async function NearPage({ searchParams }: PageProps<"/cerca">) {
  const sp = await searchParams;
  const lat = Number(sp.lat);
  const lng = Number(sp.lng);
  const label = typeof sp.q === "string" ? sp.q.slice(0, 120) : "";
  const valid = Number.isFinite(lat) && Number.isFinite(lng) && lat > 39.5 && lat < 40.5 && lng > -0.6 && lng < 0.6;
  if (!valid) {
    return (
      <>
        <PageHeader eyebrow="Cerca de ti" title="Indica una dirección" subtitle="Escribe tu calle y número en el buscador y elige la sugerencia para ver qué tienes alrededor." />
        <div className="container-app"><Link href="/" className="text-sea underline">Volver al inicio</Link></div>
      </>
    );
  }
  const center = { latitude: lat, longitude: lng };
  const [stops, places, events, promos, beaches] = await Promise.all([
    getStopsNear(center, 600, 6).catch(() => []),
    getPlacesNearby({ lat, lng, radius: 700, limit: 12 }).catch(() => []),
    getEventsNear(center, 1500, 6).catch(() => []),
    getPromotionsNear(center, 1200, 6).catch(() => []),
    getBeaches().catch(() => []),
  ]);
  const firstStops = stops.slice(0, 2);
  const departures = await Promise.all(firstStops.map(async (s) => ({ stop: s, live: await applyRealtime(await getDepartures(s.id, { limit: 5, windowMinutes: 180 }).catch(() => []), s) })));
  const nearestBeach = beaches.map((b) => ({ b, d: distanceMeters(center, b) })).sort((a, b) => a.d - b.d)[0];
  const markers = [
    { id: "here", latitude: lat, longitude: lng, title: label || "Tu dirección", color: "#e0653a", size: 11 },
    ...stops.map((s) => ({ id: s.id, latitude: s.latitude, longitude: s.longitude, title: s.name, subtitle: s.route_short_names.join(", "), href: `/transporte/paradas/${encodeURIComponent(s.id)}`, category: "transporte" })),
    ...places.slice(0, 12).map((p) => ({ id: p.id, latitude: p.latitude!, longitude: p.longitude!, title: p.name, subtitle: p.category, href: `/lugares/${p.slug}`, category: p.category })).filter((m) => Number.isFinite(m.latitude)),
  ];
  return (
    <>
      <PageHeader eyebrow="Cerca de ti" title={label || "Alrededor de esta dirección"} subtitle="Transporte, sitios, eventos y promociones a pocos minutos a pie. Direcciones: © Dirección General del Catastro.">
        <div className="flex flex-wrap gap-2 text-sm">
          <Link href={`/transporte?lat=${lat}&lng=${lng}`} className="inline-flex items-center gap-1.5 rounded-full bg-primary px-3.5 py-2 font-semibold text-primary-foreground"><Bus size={16} weight="duotone" aria-hidden /> Todas las paradas cerca</Link>
          <Link href={`/mapa?lat=${lat}&lng=${lng}`} className="inline-flex items-center gap-1.5 rounded-full border border-border px-3.5 py-2 font-medium hover:bg-muted"><MapPin size={16} weight="duotone" aria-hidden /> Ver en el mapa</Link>
          <a href={`https://www.openstreetmap.org/directions?to=${lat},${lng}`} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-1.5 rounded-full border border-border px-3.5 py-2 font-medium hover:bg-muted"><NavigationArrow size={16} weight="duotone" aria-hidden /> Cómo llegar</a>
        </div>
      </PageHeader>
      <div className="container-app space-y-10">
        <MapViewLazy className="h-72 sm:h-80" cluster={false} markers={markers} showUserLocation={false} />

        <section>
          <h2 className="inline-flex items-center gap-2 text-xl font-semibold"><Bus size={22} weight="duotone" className="text-sea" aria-hidden /> Próximas salidas</h2>
          {departures.length ? (
            <div className="mt-3 grid grid-cols-1 gap-4 lg:grid-cols-2">
              {departures.map(({ stop, live }) => (
                <div key={stop.id} className="min-w-0 rounded-2xl bg-card p-3 ring-1 ring-foreground/[0.07] shadow-sm">
                  <div className="mb-2 flex items-center justify-between gap-2">
                    <Link href={`/transporte/paradas/${encodeURIComponent(stop.id)}`} className="font-semibold hover:underline">{stop.name}</Link>
                    <span className="text-xs text-muted-foreground">a {formatDistance(stop.distance_m)}</span>
                  </div>
                  <LiveDepartures stopId={stop.id} initial={live.items} initialRealtime={live.realtime} attribution={live.attribution} />
                </div>
              ))}
            </div>
          ) : (
            <p className="mt-2 text-sm text-muted-foreground">No hay paradas a menos de 600 m en nuestros horarios.</p>
          )}
          {stops.length > 2 ? <div className="mt-3 grid gap-2 sm:grid-cols-2">{stops.slice(2).map((s) => <StopCard key={s.id} stop={s} distance={s.distance_m} />)}</div> : null}
        </section>

        {places.length ? (
          <section>
            <h2 className="inline-flex items-center gap-2 text-xl font-semibold"><ForkKnife size={22} weight="duotone" className="text-sun-ink" aria-hidden /> Sitios a menos de 700 m</h2>
            <div className="mt-3"><CardGrid>{places.slice(0, 9).map((p) => <PlaceCard key={p.id} place={p} distance={p.distance_m} />)}</CardGrid></div>
          </section>
        ) : null}

        {events.length ? (
          <section>
            <h2 className="inline-flex items-center gap-2 text-xl font-semibold"><CalendarBlank size={22} weight="duotone" className="text-coral" aria-hidden /> Eventos cerca</h2>
            <div className="mt-3"><CardGrid>{events.map((e) => <EventCard key={e.id} event={e} compact />)}</CardGrid></div>
          </section>
        ) : null}

        {promos.length ? (
          <section>
            <h2 className="inline-flex items-center gap-2 text-xl font-semibold"><Tag size={22} weight="duotone" className="text-pine" aria-hidden /> Promociones cerca</h2>
            <div className="mt-3"><CardGrid>{promos.map((p) => <PromotionCard key={p.id} promotion={p} distance={p.distance_m} />)}</CardGrid></div>
          </section>
        ) : null}

        {nearestBeach ? (
          <p className="inline-flex items-center gap-2 text-sm text-muted-foreground"><Umbrella size={16} weight="duotone" aria-hidden /> Playa más cercana: <Link href={`/playas/${nearestBeach.b.slug}`} className="font-medium text-foreground underline">{nearestBeach.b.name}</Link> a {formatDistance(nearestBeach.d)}.</p>
        ) : null}
      </div>
    </>
  );
}
