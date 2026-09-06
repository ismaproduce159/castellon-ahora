import Link from "next/link";
import { notFound } from "next/navigation";
import { Clock } from "@phosphor-icons/react/dist/ssr";
import { FreshnessIndicator } from "@/components/common/badges";
import { StopCard } from "@/components/cards/transport-card";
import { MapViewLazy } from "@/components/map/map-view-lazy";
import { LiveDepartures } from "@/components/transport/live-departures";
import { applyRealtime } from "@/lib/data/realtime";
import { getDepartures, getNextServiceDepartures, getStopById, getStopsNear, getTransportAlerts, getTransportSummary } from "@/lib/data/transport";
import { TRANSPORT_KIND_LABELS } from "@/lib/schemas";
import { breadcrumbJsonLd, JsonLdScript } from "@/lib/seo/jsonld";
import { buildMetadata } from "@/lib/seo/metadata";
import { toMadridParts } from "@/lib/time";

export async function generateMetadata({ params }: PageProps<"/transporte/paradas/[id]">) {
  const { id } = await params;
  const stop = await getStopById(decodeURIComponent(id)).catch(() => null);
  if (!stop) return buildMetadata({ title: "Parada no encontrada", description: "", path: `/transporte/paradas/${id}`, noIndex: true });
  return buildMetadata({ title: `Parada ${stop.name}: próximas salidas`, description: `Próximas salidas programadas en la parada ${stop.name} (${stop.route_short_names.join(", ")}) en ${stop.municipality ?? "Castellón"}.`, path: `/transporte/paradas/${encodeURIComponent(stop.id)}` });
}

export default async function StopPage({ params }: PageProps<"/transporte/paradas/[id]">) {
  const { id } = await params;
  const stopId = decodeURIComponent(id);
  const stop = await getStopById(stopId).catch(() => null);
  if (!stop) notFound();
  const [scheduled, nearby, alerts, summary] = await Promise.all([getDepartures(stop.id, { limit: 14, windowMinutes: 240 }), getStopsNear(stop, 350, 6).then((l) => l.filter((s) => s.id !== stop.id)), getTransportAlerts(stop.kind), getTransportSummary().catch(() => null)]);
  const live = await applyRealtime(scheduled, stop);
  const next = live.items.length || live.realtime ? null : await getNextServiceDepartures(stop.id, { limit: 14 }).catch(() => null);
  const operatorUrl = stop.kind === "TRAM" ? "https://www.tramcastellon.com/" : stop.kind === "CERCANIAS" ? "https://www.renfe.com/es/es/cercanias/cercanias-valencia" : stop.feed_id === "urban" ? "https://www.tucs.es/herramientas-de-viaje/horarios-y-rutas/" : "https://www.gva.es/es/inicio/atencion_ciudadano/buscadores/transportes";
  const now = toMadridParts();
  const relevantAlerts = alerts.filter((a) => !a.route_short_names.length || a.route_short_names.some((r) => stop.route_short_names.includes(r)));
  return (
    <article className="container-app pt-4">
      <JsonLdScript data={breadcrumbJsonLd([{ name: "Inicio", href: "/" }, { name: "Transporte", href: "/transporte" }, { name: stop.name, href: `/transporte/paradas/${encodeURIComponent(stop.id)}` }])} />
      <p className="text-xs text-muted-foreground"><Link href="/transporte" className="hover:underline">Transporte</Link> / Parada</p>
      <h1 className="mt-1 text-2xl font-semibold sm:text-3xl">{stop.name}</h1>
      <p className="mt-1 text-sm text-muted-foreground">{TRANSPORT_KIND_LABELS[stop.kind]}{stop.municipality ? ` · ${stop.municipality}` : ""} · Líneas: {stop.route_short_names.join(", ") || "—"}</p>
      <div className="mt-5 grid gap-6 lg:grid-cols-[1.2fr_1fr]">
        <section className="min-w-0">
          <h2 className="inline-flex items-center gap-2 text-lg font-semibold"><Clock className="size-4 text-sea" aria-hidden /> Próximas salidas <span className="text-sm font-normal text-muted-foreground">(hora local {now.time})</span></h2>
          {relevantAlerts.length ? <p className="mt-2 rounded-xl bg-sun/10 px-3 py-2 text-sm">⚠️ Hay {relevantAlerts.length} aviso(s) de servicio que pueden afectar a esta parada. <Link href="/transporte" className="underline">Ver avisos</Link></p> : null}
          <div className="mt-3">
            <LiveDepartures stopId={stop.id} initial={next ? next.items : live.items} initialRealtime={live.realtime} attribution={live.attribution} initialFutureDay={Boolean(next)} initialFutureReason={next?.reason ?? null} initialServiceDate={next?.service_date} operatorUrl={operatorUrl} />
          </div>
          <p className="mt-2 text-xs text-muted-foreground">{live.realtime ? (stop.feed_id === "urban" ? "Llegadas en tiempo real de tucs.es cruzadas con el horario oficial (GTFS del Ajuntament de Castelló); las horas tachadas son las programadas." : "Retrasos y cancelaciones según el operador; el horario base es el GTFS oficial.") : "Horario programado (GTFS oficial). El operador no publica tiempo real para este servicio; ante incidencias, consulta sus avisos."}</p>
          <FreshnessIndicator className="mt-1" date={summary?.feedsUpdatedAt} sourceName={stop.feed_id === "urban" ? "TUCS (GTFS)" : stop.feed_id === "renfe" ? "Renfe (GTFS y GTFS-RT, datos abiertos)" : "Generalitat Valenciana (GTFS, CC-BY)"} sourceUrl={stop.feed_id === "renfe" ? "https://data.renfe.com/dataset/horarios-cercanias" : "https://dadesobertes.gva.es/es/dataset/tra-hyr-atmv-horaris-i-rutes"} />
        </section>
        <aside className="min-w-0 space-y-4">
          <MapViewLazy className="h-64" cluster={false} showUserLocation={false} markers={[{ id: stop.id, latitude: stop.latitude, longitude: stop.longitude, title: stop.name, category: "transporte", color: "#e0653a" }, ...nearby.map((s) => ({ id: s.id, latitude: s.latitude, longitude: s.longitude, title: s.name, subtitle: s.route_short_names.join(", "), href: `/transporte/paradas/${encodeURIComponent(s.id)}`, category: "transporte" }))]} />
          {nearby.length ? <div><h2 className="mb-2 text-sm font-semibold">Otras paradas cerca</h2><div className="grid grid-cols-1 gap-2">{nearby.map((s) => <StopCard key={s.id} stop={s} distance={s.distance_m} />)}</div></div> : null}
        </aside>
      </div>
    </article>
  );
}
