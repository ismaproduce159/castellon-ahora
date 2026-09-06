import { Suspense } from "react";
import { Lightning } from "@phosphor-icons/react/dist/ssr";
import { ModeCard } from "@/components/transport/mode-card";
import { TRANSPORT_PHOTOS } from "@/content/transport-media";
import { SearchBar } from "@/components/common/search-bar";
import { FreshnessIndicator } from "@/components/common/badges";
import { EmptyState, Unavailable } from "@/components/common/empty-state";
import { NearMeButton, NearMePlaceholder } from "@/components/common/near-me-button";
import { PageHeader } from "@/components/common/section";
import { AlertCard, StopCard } from "@/components/cards/transport-card";
import { LiveTransportMap } from "@/components/transport/live-map";
import { getLiveVehicles } from "@/lib/data/realtime";
import { getRoutes, getStops, getStopsNear, getTransportAlerts, getTransportSummary } from "@/lib/data/transport";
import { realtimeFeeds } from "@/lib/realtime/gtfs-rt";
import { StopsNearQuerySchema } from "@/lib/schemas";
import { breadcrumbJsonLd, JsonLdScript } from "@/lib/seo/jsonld";
import { buildMetadata } from "@/lib/seo/metadata";

export const metadata = buildMetadata({
  title: "Transporte en Castellón: TRAM, autobuses y Cercanías en tiempo real",
  description: "Próximas salidas por parada, trenes de Cercanías C6 en directo, líneas del TRAM y autobuses urbanos e interurbanos de Castelló con horarios oficiales y avisos de servicio.",
  path: "/transporte",
});

export default async function TransportPage({ searchParams }: PageProps<"/transporte">) {
  const sp = await searchParams;
  const q = typeof sp.q === "string" ? sp.q.trim() : "";
  const near = StopsNearQuerySchema.safeParse({ lat: sp.lat, lng: sp.lng, radius: 600, limit: 12 });
  let summary: Awaited<ReturnType<typeof getTransportSummary>> | null = null;
  let routes: Awaited<ReturnType<typeof getRoutes>> = [];
  let stops: Array<Awaited<ReturnType<typeof getStops>>[number] & { distance_m?: number }> = [];
  try {
    [summary, routes] = await Promise.all([getTransportSummary(), getRoutes()]);
    if (near.success) stops = await getStopsNear({ latitude: near.data.lat, longitude: near.data.lng }, near.data.radius, near.data.limit);
    else if (q.length >= 2) stops = await getStops({ q, limit: 30 });
  } catch {
    summary = null;
  }
  const [alerts, live] = await Promise.all([getTransportAlerts(), getLiveVehicles().catch(() => null)]);
  const tram = routes.filter((r) => r.kind === "TRAM");
  const cercanias = routes.filter((r) => r.kind === "CERCANIAS");
  const liveFeeds = realtimeFeeds().filter((f) => f.vehicles_url);
  const liveKinds = [...new Set(liveFeeds.map((f) => f.kind))];
  void liveFeeds;
  return (
    <>
      <JsonLdScript data={breadcrumbJsonLd([{ name: "Inicio", href: "/" }, { name: "Transporte", href: "/transporte" }])} />
      <PageHeader eyebrow="Movilidad" title="Transporte en Castellón" subtitle="Busca tu parada o tu dirección y verás las próximas salidas al momento.">
        <div className="flex flex-wrap items-center gap-2">
          <SearchBar size="md" defaultValue={q} placeholder="Tu dirección, parada o estación…" addressBasePath="/transporte" submitPath="/transporte" className="flex-1 basis-64" />
          <Suspense fallback={<NearMePlaceholder label="Paradas cerca de mí" />}><NearMeButton basePath="/transporte" label="Paradas cerca de mí" /></Suspense>
        </div>
      </PageHeader>
      <div className="container-app space-y-10">
        {summary === null ? <Unavailable what="Datos de transporte" source="GVA Open Data / TUCS / Renfe" /> : null}
        {stops.length ? (
          <section>
            <h2 className="mb-3 text-lg font-semibold">{near.success ? "Paradas cerca de ti" : `Paradas para «${q}»`}</h2>
            <div className="grid gap-2 sm:grid-cols-2">{stops.map((s) => <StopCard key={s.id} stop={s} distance={s.distance_m} />)}</div>
          </section>
        ) : q.length >= 2 || near.success ? (
          <EmptyState title="No encontramos paradas" description="Prueba con otro nombre o amplía la zona." />
        ) : null}

        <section aria-labelledby="modos">
          <h2 id="modos" className="sr-only">Modos de transporte</h2>
          <div className="grid gap-4 sm:grid-cols-3">
            <ModeCard href="/transporte/autobuses" photo={TRANSPORT_PHOTOS.bus} title="Autobús urbano" meta={summary ? `${summary.counts.URBANO} líneas TUCS · ${summary.counts.INTERURBANO} interurbanas` : "TUCS e interurbanos"} badge="Tiempo real · tucs.es" priority />
            <ModeCard href="/transporte/tram" photo={TRANSPORT_PHOTOS.tram} title="TRAM" meta={tram.length ? `${tram.length} líneas: ${tram.map((r) => r.short_name).join(", ")} · UJI, centro, Grau y playas` : "UJI, centro, Grau y playas"} />
            <ModeCard href={cercanias[0] ? `/transporte/lineas/${encodeURIComponent(cercanias[0].id)}` : "https://www.renfe.com/es/es/cercanias/cercanias-valencia"} photo={TRANSPORT_PHOTOS.tren} title="Cercanías C6" meta="Castelló – Vila-real – Borriana – Nules – Sagunt – València" badge={live && live.vehicles.length ? `${live.vehicles.length} ${live.vehicles.length === 1 ? "tren" : "trenes"} en directo` : "Tiempo real · Renfe"} />
          </div>
        </section>

        <section aria-labelledby="en-directo">
          <div className="mb-3 flex flex-wrap items-end justify-between gap-2">
            <h2 id="en-directo" className="inline-flex items-center gap-2 text-xl font-semibold sm:text-2xl"><Lightning size={22} weight="duotone" className="text-sun-ink" aria-hidden /> Ahora en directo</h2>
            {live ? <span className="rounded-full bg-pine/15 px-3 py-1 text-xs font-semibold text-pine">{live.vehicles.length} en circulación</span> : null}
          </div>
          <div className="grid gap-4 lg:grid-cols-[1.5fr_1fr]">
            <LiveTransportMap kind={liveKinds.length === 1 ? liveKinds[0] : undefined} initial={live ?? undefined} stops={[]} />
            <div className="space-y-3">
              <h3 className="text-sm font-semibold">Avisos de servicio</h3>
              {alerts.length ? <div className="grid grid-cols-1 gap-2">{alerts.slice(0, 4).map((a) => <AlertCard key={a.id} alert={a} />)}</div> : <p className="rounded-2xl bg-card p-4 text-sm text-muted-foreground ring-1 ring-foreground/[0.07] shadow-sm">Sin avisos publicados por TUCS o Renfe ahora mismo.</p>}
            </div>
          </div>
        </section>

        <FreshnessIndicator date={summary?.feedsUpdatedAt} sourceName="Generalitat Valenciana (GTFS, CC-BY) · TUCS · Renfe (GTFS y GTFS-RT)" sourceUrl="https://dadesobertes.gva.es/es/dataset/tra-hyr-atmv-horaris-i-rutes" />
      </div>
    </>
  );
}
