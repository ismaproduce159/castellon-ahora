import { FreshnessIndicator } from "@/components/common/badges";
import { EmptyState } from "@/components/common/empty-state";
import { PhotoHeader } from "@/components/common/section";
import { TRANSPORT_PHOTOS } from "@/content/transport-media";
import { AlertCard, RouteCard } from "@/components/cards/transport-card";
import { MapViewLazy } from "@/components/map/map-view-lazy";
import { getRouteById, getRoutes, getTransportAlerts, getTransportSummary } from "@/lib/data/transport";
import { breadcrumbJsonLd, JsonLdScript } from "@/lib/seo/jsonld";
import { buildMetadata } from "@/lib/seo/metadata";

export const metadata = buildMetadata({
  title: "TRAM de Castelló: líneas T1, T2 y T3, paradas y horarios",
  description: "Líneas del TRAM de Castelló (UJI – Grau – Platja – Serradal): paradas, horarios programados oficiales de la Generalitat y avisos de servicio.",
  path: "/transporte/tram",
});

export default async function TramPage() {
  const [routes, alerts, summary] = await Promise.all([getRoutes("TRAM").catch(() => []), getTransportAlerts("TRAM"), getTransportSummary().catch(() => null)]);
  const details = await Promise.all(routes.map((r) => getRouteById(r.id)));
  const stops = new Map<string, { id: string; latitude: number; longitude: number; name: string; routes: string[] }>();
  for (const d of details) for (const s of d?.stops ?? []) {
    const prev = stops.get(s.id);
    stops.set(s.id, { id: s.id, latitude: s.latitude, longitude: s.longitude, name: s.name, routes: [...new Set([...(prev?.routes ?? []), d!.route.short_name])] });
  }
  return (
    <>
      <JsonLdScript data={breadcrumbJsonLd([{ name: "Inicio", href: "/" }, { name: "Transporte", href: "/transporte" }, { name: "TRAM", href: "/transporte/tram" }])} />
      <PhotoHeader eyebrow="Transporte" title="TRAM de Castelló" subtitle="UJI, centro, Grau y playas por plataforma reservada. Horario oficial de la Generalitat." photo={TRANSPORT_PHOTOS.tram} />
      <div className="container-app space-y-6">
        {alerts.length ? <div className="grid gap-2 md:grid-cols-2">{alerts.map((a) => <AlertCard key={a.id} alert={a} />)}</div> : null}
        {routes.length ? (
          <div className="grid gap-6 lg:grid-cols-[1fr_1.3fr]">
            <div className="grid grid-cols-1 gap-2">{routes.map((r) => <RouteCard key={r.id} route={r} />)}</div>
            <MapViewLazy className="h-[420px] lg:h-full" cluster={false} line={details.find((d) => d?.geometry.length)?.geometry} markers={[...stops.values()].map((s) => ({ id: s.id, latitude: s.latitude, longitude: s.longitude, title: s.name, subtitle: s.routes.join(", "), href: `/transporte/paradas/${encodeURIComponent(s.id)}`, category: "transporte" }))} />
          </div>
        ) : (
          <EmptyState title="Horarios del TRAM temporalmente no disponibles" description="No hemos podido cargar el GTFS de la Generalitat. Inténtalo en unos minutos." />
        )}
        <FreshnessIndicator date={summary?.feedsUpdatedAt} sourceName="Generalitat Valenciana — Dades Obertes (CC-BY)" sourceUrl="https://dadesobertes.gva.es/es/dataset/tra-hyr-atmv-horaris-i-rutes" />
      </div>
    </>
  );
}
