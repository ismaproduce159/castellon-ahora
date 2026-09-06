import Link from "next/link";
import { Suspense } from "react";
import { Bus, Search, TrainFront, TramFront } from "lucide-react";
import { FreshnessIndicator } from "@/components/common/badges";
import { EmptyState, Unavailable } from "@/components/common/empty-state";
import { NearMeButton, NearMePlaceholder } from "@/components/common/near-me-button";
import { PageHeader } from "@/components/common/section";
import { AlertCard, RouteCard, StopCard } from "@/components/cards/transport-card";
import { getRoutes, getStops, getStopsNear, getTransportAlerts, getTransportSummary } from "@/lib/data/transport";
import { StopsNearQuerySchema } from "@/lib/schemas";
import { breadcrumbJsonLd, JsonLdScript } from "@/lib/seo/jsonld";
import { buildMetadata } from "@/lib/seo/metadata";

export const metadata = buildMetadata({
  title: "Transporte en Castellón: TRAM, autobuses y Cercanías",
  description: "Líneas, paradas, horarios programados y avisos del TRAM de Castelló, autobuses urbanos (TUCS) e interurbanos (Benicàssim, Vila-real, Borriol, Valencia) y Cercanías.",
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
  const alerts = await getTransportAlerts();
  const tram = routes.filter((r) => r.kind === "TRAM");
  return (
    <>
      <JsonLdScript data={breadcrumbJsonLd([{ name: "Inicio", href: "/" }, { name: "Transporte", href: "/transporte" }])} />
      <PageHeader eyebrow="Movilidad" title="Transporte en Castellón" subtitle="¿Qué autobús cojo? ¿Cuándo pasa? ¿Qué línea llega al Grao? Horarios programados oficiales (GTFS) y avisos de servicio.">
        <form action="/transporte" method="get" className="flex flex-wrap items-center gap-2">
          <label className="relative flex-1 basis-64">
            <Search className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground" aria-hidden />
            <input type="search" name="q" defaultValue={q} placeholder="Buscar parada (calle, plaza, municipio…)" className="h-10 w-full rounded-full border border-border bg-card pl-9 pr-3 text-sm" />
          </label>
          <button type="submit" className="h-10 rounded-full bg-primary px-4 text-sm font-semibold text-primary-foreground">Buscar</button>
          <Suspense fallback={<NearMePlaceholder label="Paradas cerca de mí" />}><NearMeButton basePath="/transporte" label="Paradas cerca de mí" /></Suspense>
        </form>
      </PageHeader>
      <div className="container-app space-y-8">
        {summary === null ? <Unavailable what="Datos de transporte" source="GVA Open Data / TUCS" /> : null}
        {stops.length ? (
          <section>
            <h2 className="mb-2 text-lg font-semibold">{near.success ? "Paradas cerca de ti" : `Paradas para «${q}»`}</h2>
            <div className="grid gap-2 sm:grid-cols-2">{stops.map((s) => <StopCard key={s.id} stop={s} distance={s.distance_m} />)}</div>
          </section>
        ) : q.length >= 2 || near.success ? (
          <EmptyState title="No encontramos paradas" description="Prueba con otro nombre o amplía la zona." />
        ) : null}

        {alerts.length ? (
          <section>
            <h2 className="mb-2 text-lg font-semibold">Avisos de servicio</h2>
            <div className="grid gap-2 md:grid-cols-2">{alerts.slice(0, 6).map((a) => <AlertCard key={a.id} alert={a} />)}</div>
          </section>
        ) : null}

        <section className="grid gap-3 sm:grid-cols-3">
          <Link href="/transporte/tram" className="rounded-2xl bg-card p-4 ring-1 ring-foreground/10 card-hover">
            <TramFront className="size-6 text-coral" aria-hidden />
            <h2 className="mt-2 font-semibold">TRAM de Castelló</h2>
            <p className="text-sm text-muted-foreground">{tram.length ? `${tram.length} líneas: ${tram.map((r) => r.short_name).join(", ")}` : "Horarios no disponibles"}</p>
          </Link>
          <Link href="/transporte/autobuses" className="rounded-2xl bg-card p-4 ring-1 ring-foreground/10 card-hover">
            <Bus className="size-6 text-sea" aria-hidden />
            <h2 className="mt-2 font-semibold">Autobuses</h2>
            <p className="text-sm text-muted-foreground">{summary ? `${summary.counts.URBANO} urbanas · ${summary.counts.INTERURBANO} interurbanas` : "—"}</p>
          </Link>
          <a href="https://www.renfe.com/es/es/cercanias/cercanias-valencia" target="_blank" rel="noopener noreferrer" className="rounded-2xl bg-card p-4 ring-1 ring-foreground/10 card-hover">
            <TrainFront className="size-6 text-sea-deep" aria-hidden />
            <h2 className="mt-2 font-semibold">Cercanías C-6</h2>
            <p className="text-sm text-muted-foreground">Castelló – Vila-real – Borriana – València. Avisos oficiales de Renfe en esta página.</p>
          </a>
        </section>

        {tram.length ? (
          <section>
            <h2 className="mb-2 text-lg font-semibold">Líneas TRAM</h2>
            <div className="grid gap-2 md:grid-cols-3">{tram.map((r) => <RouteCard key={r.id} route={r} />)}</div>
          </section>
        ) : null}
        <FreshnessIndicator date={summary?.feedsUpdatedAt} sourceName="Generalitat Valenciana (GTFS, CC-BY) · TUCS · Renfe" sourceUrl="https://dadesobertes.gva.es/es/dataset/tra-hyr-atmv-horaris-i-rutes" />
        {summary && !summary.urbanAvailable ? <p className="text-xs text-muted-foreground">Horarios del autobús urbano (TUCS): pendientes de disponer de un feed GTFS abierto. Mientras tanto mostramos los avisos oficiales de TUCS y los horarios en PDF en <a className="underline" href="https://www.tucs.es/herramientas-de-viaje/horarios-y-rutas/" target="_blank" rel="noopener noreferrer">tucs.es</a>.</p> : null}
      </div>
    </>
  );
}
