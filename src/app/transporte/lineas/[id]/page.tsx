import Link from "next/link";
import { notFound } from "next/navigation";
import { FreshnessIndicator } from "@/components/common/badges";
import { AlertCard, RouteChip } from "@/components/cards/transport-card";
import { MapViewLazy } from "@/components/map/map-view-lazy";
import { LiveTransportMap } from "@/components/transport/live-map";
import { realtimeFeeds } from "@/lib/realtime/gtfs-rt";
import { getRouteById, getTransportAlerts, getTransportSummary } from "@/lib/data/transport";
import { TRANSPORT_KIND_LABELS } from "@/lib/schemas";
import { breadcrumbJsonLd, JsonLdScript } from "@/lib/seo/jsonld";
import { buildMetadata } from "@/lib/seo/metadata";

export async function generateMetadata({ params }: PageProps<"/transporte/lineas/[id]">) {
  const { id } = await params;
  const data = await getRouteById(decodeURIComponent(id)).catch(() => null);
  if (!data) return buildMetadata({ title: "Línea no encontrada", description: "", path: `/transporte/lineas/${id}`, noIndex: true });
  return buildMetadata({ title: `Línea ${data.route.short_name} ${data.route.long_name}: paradas y horarios`, description: `Recorrido y paradas de la línea ${data.route.short_name} (${TRANSPORT_KIND_LABELS[data.route.kind]}) ${data.route.long_name}.`, path: `/transporte/lineas/${encodeURIComponent(data.route.id)}` });
}

export default async function RoutePage({ params }: PageProps<"/transporte/lineas/[id]">) {
  const { id } = await params;
  const data = await getRouteById(decodeURIComponent(id)).catch(() => null);
  if (!data) notFound();
  const { route, stops, geometry } = data;
  const [alerts, summary] = await Promise.all([getTransportAlerts(route.kind), getTransportSummary().catch(() => null)]);
  const relevant = alerts.filter((a) => !a.route_short_names.length || a.route_short_names.includes(route.short_name));
  return (
    <article className="container-app pt-4">
      <JsonLdScript data={breadcrumbJsonLd([{ name: "Inicio", href: "/" }, { name: "Transporte", href: "/transporte" }, { name: `Línea ${route.short_name}`, href: `/transporte/lineas/${encodeURIComponent(route.id)}` }])} />
      <p className="text-xs text-muted-foreground"><Link href="/transporte" className="hover:underline">Transporte</Link> / {TRANSPORT_KIND_LABELS[route.kind]}</p>
      <h1 className="mt-1 flex items-center gap-3 text-2xl font-semibold sm:text-3xl"><RouteChip route={route} className="h-9 min-w-12 text-base" /> {route.long_name}</h1>
      <p className="mt-1 text-sm text-muted-foreground">{route.agency_name}{route.municipalities.length ? ` · ${route.municipalities.join(", ")}` : ""}</p>
      {relevant.length ? <div className="mt-4 grid gap-2 md:grid-cols-2">{relevant.map((a) => <AlertCard key={a.id} alert={a} />)}</div> : null}
      <div className="mt-5 grid gap-6 lg:grid-cols-[1fr_1.3fr]">
        <section>
          <h2 className="mb-2 text-lg font-semibold">Paradas ({stops.length})</h2>
          <ol className="relative ml-2 border-l-2 border-sea/40 pl-4">
            {stops.map((s, i) => (
              <li key={`${s.id}-${i}`} className="relative py-1.5">
                <span className="absolute top-3 -left-[23px] size-3 rounded-full border-2 border-sea bg-background" aria-hidden />
                <Link href={`/transporte/paradas/${encodeURIComponent(s.id)}`} className="text-sm font-medium hover:underline">{s.name}</Link>
                {s.municipality ? <span className="ml-1 text-xs text-muted-foreground">{s.municipality}</span> : null}
              </li>
            ))}
          </ol>
        </section>
        {realtimeFeeds().some((f) => f.feed_id === route.feed_id && f.vehicles_url) ? (
            <LiveTransportMap kind={route.kind} line={geometry} stops={stops.map((s) => ({ id: s.id, latitude: s.latitude, longitude: s.longitude, title: s.name, href: `/transporte/paradas/${encodeURIComponent(s.id)}`, category: "transporte" }))} />
          ) : (
            <MapViewLazy className="h-[420px] lg:h-full lg:min-h-[520px]" cluster={false} line={geometry} markers={stops.map((s) => ({ id: s.id, latitude: s.latitude, longitude: s.longitude, title: s.name, href: `/transporte/paradas/${encodeURIComponent(s.id)}`, category: "transporte" }))} />
          )}
      </div>
      <FreshnessIndicator className="mt-4" date={summary?.feedsUpdatedAt} sourceName={route.feed_id === "urban" ? "TUCS (GTFS)" : route.feed_id === "renfe" ? "Renfe (GTFS y GTFS-RT, datos abiertos)" : "Generalitat Valenciana (GTFS, CC-BY)"} sourceUrl={route.feed_id === "renfe" ? "https://data.renfe.com/dataset/horarios-cercanias" : "https://dadesobertes.gva.es/es/dataset/tra-hyr-atmv-horaris-i-rutes"} />
    </article>
  );
}
