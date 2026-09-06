import Image from "next/image";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Wheelchair as Accessibility, Bus, Car, Lifebuoy as LifeBuoy, Umbrella, Waves } from "@phosphor-icons/react/dist/ssr";
import { FreshnessIndicator } from "@/components/common/badges";
import { FavoriteButton } from "@/components/common/favorite-button";
import { ShareButton } from "@/components/common/share-button";
import { CardRow, Section } from "@/components/common/section";
import { WeatherWidget } from "@/components/common/weather-widget";
import { PlaceCard } from "@/components/cards/place-card";
import { PromotionCard } from "@/components/cards/promotion-card";
import { StopCard } from "@/components/cards/transport-card";
import { MapViewLazy } from "@/components/map/map-view-lazy";
import { getBeachBySlug } from "@/lib/data/beaches";
import { getPlacesNearby } from "@/lib/data/places";
import { getPromotionsNear } from "@/lib/data/promotions";
import { getStopsNear } from "@/lib/data/transport";
import { getWeather } from "@/lib/data/weather";
import { beachJsonLd, breadcrumbJsonLd, JsonLdScript } from "@/lib/seo/jsonld";
import { buildMetadata } from "@/lib/seo/metadata";

// Contenido dependiente de fuentes en vivo: se renderiza en cada petición (sin prerender en build)
export const dynamic = "force-dynamic";

export async function generateMetadata({ params }: PageProps<"/playas/[slug]">) {
  const { slug } = await params;
  const beach = await getBeachBySlug(slug);
  if (!beach) return buildMetadata({ title: "Playa no encontrada", description: "", path: `/playas/${slug}`, noIndex: true });
  return buildMetadata({ title: `${beach.name} (Castellón): servicios, tiempo y cómo llegar`, description: beach.description ?? `${beach.name} en Castelló de la Plana.`, path: `/playas/${beach.slug}`, image: beach.image_url });
}

export default async function BeachDetailPage({ params }: PageProps<"/playas/[slug]">) {
  const { slug } = await params;
  const beach = await getBeachBySlug(slug);
  if (!beach) notFound();
  const center = { latitude: beach.latitude, longitude: beach.longitude };
  const [weather, places, promos, stops] = await Promise.all([getWeather(), getPlacesNearby({ lat: center.latitude, lng: center.longitude, radius: 1500, limit: 8 }), getPromotionsNear(center, 1200, 4), getStopsNear(center, 700, 4).catch(() => [])]);
  const rows = [
    { icon: Umbrella, label: "Servicios", value: beach.services.length ? beach.services.join(", ") : "Consultar fuente oficial" },
    { icon: Accessibility, label: "Accesibilidad", value: beach.accessibility },
    { icon: Car, label: "Parking", value: beach.parking },
    { icon: Bus, label: "Transporte", value: beach.transport },
    { icon: LifeBuoy, label: "Socorrismo", value: beach.lifeguard_info ?? "Sin información oficial disponible en la plataforma" },
    { icon: Waves, label: "Estado del mar", value: weather?.sea?.wave_height_m != null ? `Olas ${weather.sea.wave_height_m.toFixed(1)} m${weather.sea.sea_temp != null ? ` · agua ${Math.round(weather.sea.sea_temp)} °C` : ""} (${weather.sea.source})` : "No disponible" },
  ];
  return (
    <article>
      <JsonLdScript data={[beachJsonLd(beach), breadcrumbJsonLd([{ name: "Inicio", href: "/" }, { name: "Playas", href: "/playas" }, { name: beach.name, href: `/playas/${beach.slug}` }])]} />
      <div className="container-app pt-4 text-xs text-muted-foreground"><Link href="/playas" className="hover:underline">Playas</Link> / {beach.name}</div>
      <div className="container-app mt-2 grid gap-6 lg:grid-cols-[1.2fr_1fr]">
        <div className="min-w-0">
          {beach.image_url ? (
            <figure className="mb-4">
              <div className="relative aspect-[16/8] overflow-hidden rounded-3xl bg-muted">
                <Image src={beach.image_url} alt={beach.name} fill priority sizes="(max-width: 1024px) 100vw, 60vw" className="object-cover" />
              </div>
              {beach.image_credit ? <figcaption className="mt-1 text-right text-[11px] text-muted-foreground">Foto: {beach.image_credit_url ? <a href={beach.image_credit_url} target="_blank" rel="noopener noreferrer" className="underline">{beach.image_credit}</a> : beach.image_credit}</figcaption> : null}
            </figure>
          ) : null}
          <h1 className="text-3xl font-semibold sm:text-4xl">{beach.name}</h1>
          <p className="mt-2 text-muted-foreground">{beach.description}</p>
          <div className="mt-3 flex gap-2">
            <FavoriteButton type="beach" id={beach.id} slug={beach.slug} title={beach.name} subtitle="Playa" showLabel />
            <ShareButton title={beach.name} />
          </div>
          <div className="mt-5">
            <WeatherWidget weather={weather} />
          </div>
          <dl className="mt-5 grid gap-3 sm:grid-cols-2">
            {rows.map((r) => {
              const Icon = r.icon;
              return (
                <div key={r.label} className="flex gap-3 rounded-2xl bg-card p-3 ring-1 ring-foreground/[0.07] shadow-sm">
                  <Icon className="mt-0.5 size-4 shrink-0 text-sea" aria-hidden />
                  <div>
                    <dt className="text-xs text-muted-foreground">{r.label}</dt>
                    <dd className="text-sm font-medium">{r.value ?? "—"}</dd>
                  </div>
                </div>
              );
            })}
          </dl>
          {beach.distinctions.length ? (
            <p className="mt-3 text-sm">Distinciones vigentes: {beach.distinctions.map((d) => d.name).join(", ")}</p>
          ) : (
            <p className="mt-3 text-xs text-muted-foreground">Las distinciones (Bandera Azul, Q de calidad…) se muestran solo con fuente oficial y fechas de vigencia verificadas.</p>
          )}
          <FreshnessIndicator className="mt-3" date={beach.last_updated} sourceName={beach.source_name ?? "Fuente oficial"} sourceUrl={beach.source_url} />
        </div>
        <aside className="min-w-0 space-y-4">
          <MapViewLazy className="h-72" cluster={false} showUserLocation={false} markers={[{ id: beach.id, latitude: beach.latitude, longitude: beach.longitude, title: beach.name, category: "playas" }, ...stops.map((s) => ({ id: s.id, latitude: s.latitude, longitude: s.longitude, title: s.name, subtitle: s.route_short_names.join(", "), href: `/transporte/paradas/${encodeURIComponent(s.id)}`, category: "transporte" }))]} />
          {stops.length ? <div><h2 className="mb-2 text-sm font-semibold">Cómo llegar en transporte público</h2><div className="grid grid-cols-1 gap-2">{stops.map((s) => <StopCard key={s.id} stop={s} distance={s.distance_m} />)}</div></div> : null}
          {promos.length ? <div><h2 className="mb-2 text-sm font-semibold">Promociones cerca de la playa</h2><div className="grid gap-3">{promos.map((p) => <PromotionCard key={p.id} promotion={p} distance={p.distance_m} />)}</div></div> : null}
        </aside>
      </div>
      {places.length ? (
        <Section title="Qué hay cerca" href={`/lugares?lat=${beach.latitude}&lng=${beach.longitude}`}>
          <CardRow>{places.map((p) => <PlaceCard key={p.id} place={p} distance={p.distance_m} />)}</CardRow>
        </Section>
      ) : null}
    </article>
  );
}
