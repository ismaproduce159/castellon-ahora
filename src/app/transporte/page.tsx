import Link from "next/link";
import { Suspense } from "react";
import { Bus, Lightning, MagnifyingGlass, Train, Tram } from "@phosphor-icons/react/dist/ssr";
import { FreshnessIndicator } from "@/components/common/badges";
import { EmptyState, Unavailable } from "@/components/common/empty-state";
import { NearMeButton, NearMePlaceholder } from "@/components/common/near-me-button";
import { PageHeader } from "@/components/common/section";
import { AlertCard, RouteCard, StopCard } from "@/components/cards/transport-card";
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
  return (
    <>
      <JsonLdScript data={breadcrumbJsonLd([{ name: "Inicio", href: "/" }, { name: "Transporte", href: "/transporte" }])} />
      <PageHeader eyebrow="Movilidad" title="Transporte en Castellón" subtitle="Próximas salidas por parada, trenes en directo y avisos oficiales. Horarios del GTFS abierto de la Generalitat, TUCS y Renfe.">
        <form action="/transporte" method="get" className="flex flex-wrap items-center gap-2">
          <label className="relative flex-1 basis-64">
            <MagnifyingGlass size={16} className="pointer-events-none absolute top-1/2 left-3 -translate-y-1/2 text-muted-foreground" aria-hidden />
            <input type="search" name="q" defaultValue={q} placeholder="Buscar parada o estación (calle, plaza, municipio…)" className="h-11 w-full rounded-full border border-border bg-card pl-9 pr-3 text-sm" />
          </label>
          <button type="submit" className="h-11 rounded-full bg-primary px-4 text-sm font-semibold text-primary-foreground">Buscar</button>
          <Suspense fallback={<NearMePlaceholder label="Paradas cerca de mí" />}><NearMeButton basePath="/transporte" label="Paradas cerca de mí" /></Suspense>
        </form>
      </PageHeader>
      <div className="container-app space-y-10">
        {summary === null ? <Unavailable what="Datos de transporte" source="GVA Open Data / TUCS / Renfe" /> : null}
        {stops.length ? (
          <section>
            <h2 className="mb-2 text-lg font-semibold">{near.success ? "Paradas cerca de ti" : `Paradas para «${q}»`}</h2>
            <p className="mb-3 text-sm text-muted-foreground">Entra en una parada para ver las próximas salidas con cuenta atrás.</p>
            <div className="grid gap-2 sm:grid-cols-2">{stops.map((s) => <StopCard key={s.id} stop={s} distance={s.distance_m} />)}</div>
          </section>
        ) : q.length >= 2 || near.success ? (
          <EmptyState title="No encontramos paradas" description="Prueba con otro nombre o amplía la zona." />
        ) : null}

        <section aria-labelledby="en-directo">
          <div className="mb-3 flex flex-wrap items-end justify-between gap-2">
            <div>
              <h2 id="en-directo" className="inline-flex items-center gap-2 text-xl font-semibold sm:text-2xl"><Lightning size={22} weight="duotone" className="text-sun-ink" aria-hidden /> Ahora en directo</h2>
              <p className="text-sm text-muted-foreground">
                {liveKinds.includes("CERCANIAS") ? "Posición de los trenes de Cercanías (C6) publicada por Renfe cada pocos segundos." : ""}
                {!liveKinds.includes("URBANO") ? " El bus urbano (TUCS) y el TRAM aún no publican su posición en abierto: en cuanto lo hagan aparecerán aquí." : ""}
              </p>
            </div>
            {live ? <span className="rounded-full bg-pine/15 px-3 py-1 text-xs font-semibold text-pine">{live.vehicles.length} en circulación</span> : null}
          </div>
          <div className="grid gap-4 lg:grid-cols-[1.5fr_1fr]">
            <LiveTransportMap kind={liveKinds.length === 1 ? liveKinds[0] : undefined} initial={live ?? undefined} stops={[]} />
            <div className="space-y-3">
              <h3 className="text-sm font-semibold">Avisos de servicio</h3>
              {alerts.length ? <div className="grid gap-2">{alerts.slice(0, 4).map((a) => <AlertCard key={a.id} alert={a} />)}</div> : <p className="rounded-2xl bg-card p-4 text-sm text-muted-foreground ring-1 ring-foreground/[0.07] shadow-sm">Sin avisos publicados por TUCS o Renfe ahora mismo.</p>}
            </div>
          </div>
        </section>

        <section aria-labelledby="modos">
          <h2 id="modos" className="mb-3 text-xl font-semibold sm:text-2xl">Líneas</h2>
          <div className="grid gap-3 sm:grid-cols-3">
            <Link href="/transporte/tram" className="rounded-2xl bg-card p-4 ring-1 ring-foreground/[0.07] shadow-sm card-hover">
              <Tram size={28} weight="duotone" className="text-coral" aria-hidden />
              <h3 className="mt-2 font-semibold">TRAM de Castelló</h3>
              <p className="text-sm text-muted-foreground">{tram.length ? `${tram.length} líneas: ${tram.map((r) => r.short_name).join(", ")}` : "Horarios no disponibles"}</p>
            </Link>
            <Link href="/transporte/autobuses" className="rounded-2xl bg-card p-4 ring-1 ring-foreground/[0.07] shadow-sm card-hover">
              <Bus size={28} weight="duotone" className="text-sea" aria-hidden />
              <h3 className="mt-2 font-semibold">Autobuses</h3>
              <p className="text-sm text-muted-foreground">{summary ? `${summary.counts.URBANO} urbanas · ${summary.counts.INTERURBANO} interurbanas` : "—"}</p>
            </Link>
            <Link href={cercanias[0] ? `/transporte/lineas/${encodeURIComponent(cercanias[0].id)}` : "https://www.renfe.com/es/es/cercanias/cercanias-valencia"} className="rounded-2xl bg-card p-4 ring-1 ring-foreground/[0.07] shadow-sm card-hover">
              <Train size={28} weight="duotone" className="text-[#7b2d8e]" aria-hidden />
              <h3 className="mt-2 font-semibold">Cercanías C6</h3>
              <p className="text-sm text-muted-foreground">Castelló – Vila-real – Borriana – Nules – Sagunt – València. Estaciones, horarios y trenes en directo.</p>
            </Link>
          </div>
          {tram.length ? <div className="mt-4 grid gap-2 md:grid-cols-2 lg:grid-cols-4">{tram.map((r) => <RouteCard key={r.id} route={r} />)}</div> : null}
        </section>

        <FreshnessIndicator date={summary?.feedsUpdatedAt} sourceName="Generalitat Valenciana (GTFS, CC-BY) · TUCS · Renfe (GTFS y GTFS-RT)" sourceUrl="https://dadesobertes.gva.es/es/dataset/tra-hyr-atmv-horaris-i-rutes" />
        {summary && !summary.urbanAvailable ? <p className="text-xs text-muted-foreground">Horarios del autobús urbano (TUCS): pendientes de un feed GTFS abierto. Mientras tanto mostramos sus avisos oficiales y los horarios en PDF en <a className="underline" href="https://www.tucs.es/herramientas-de-viaje/horarios-y-rutas/" target="_blank" rel="noopener noreferrer">tucs.es</a>.</p> : null}
      </div>
    </>
  );
}
