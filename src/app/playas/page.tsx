import { FreshnessIndicator } from "@/components/common/badges";
import { CardGrid, PageHeader, PhotoHeader } from "@/components/common/section";
import { WeatherWidget } from "@/components/common/weather-widget";
import { BeachCard } from "@/components/cards/beach-card";
import { MapViewLazy } from "@/components/map/map-view-lazy";
import { getBeaches } from "@/lib/data/beaches";
import { getWeather } from "@/lib/data/weather";
import { breadcrumbJsonLd, JsonLdScript } from "@/lib/seo/jsonld";
import { buildMetadata } from "@/lib/seo/metadata";

// Contenido dependiente de fuentes en vivo: se renderiza en cada petición (sin prerender en build)
export const dynamic = "force-dynamic";

export const metadata = buildMetadata({
  title: "Playas de Castellón: Pinar, Gurugú y Serradal",
  description: "Guía de las playas de Castelló de la Plana: Playa del Pinar, Gurugú y Serradal. Servicios, accesibilidad, cómo llegar en TRAM, tiempo y estado del mar.",
  path: "/playas",
});

export default async function BeachesPage() {
  const [beaches, weather] = await Promise.all([getBeaches(), getWeather()]);
  const pinar = beaches.find((b) => b.slug === "playa-del-pinar") ?? beaches[0];
  return (
    <>
      <JsonLdScript data={breadcrumbJsonLd([{ name: "Inicio", href: "/" }, { name: "Playas", href: "/playas" }])} />
      {pinar?.image_url ? <PhotoHeader eyebrow="Mediterráneo" title="Playas de Castellón" subtitle="Tres playas urbanas y semiurbanas en el Grau y el litoral norte del municipio." photo={{ url: pinar.image_url, alt: pinar.name, credit: pinar.image_credit ?? "Wikimedia Commons", credit_url: pinar.image_credit_url ?? "https://commons.wikimedia.org/" }} /> : <PageHeader eyebrow="Mediterráneo" title="Playas de Castellón" subtitle="Tres playas urbanas y semiurbanas en el Grau y el litoral norte del municipio." />}
      <div className="container-app grid gap-6 lg:grid-cols-[1fr_1.2fr]">
        <div className="space-y-4">
          <WeatherWidget weather={weather} />
          <CardGrid className="sm:grid-cols-1 lg:grid-cols-1">{beaches.map((b) => <BeachCard key={b.id} beach={b} />)}</CardGrid>
          <FreshnessIndicator date={beaches[0]?.last_updated} sourceName="Castelló Turismo / OpenStreetMap" sourceUrl="https://castellonturismo.org/" />
        </div>
        <MapViewLazy className="h-[420px] lg:h-full lg:min-h-[560px]" cluster={false} markers={beaches.map((b) => ({ id: b.id, latitude: b.latitude, longitude: b.longitude, title: b.name, subtitle: "Playa", href: `/playas/${b.slug}`, category: "playas" }))} />
      </div>
    </>
  );
}
