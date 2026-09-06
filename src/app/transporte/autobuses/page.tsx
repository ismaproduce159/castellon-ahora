import Link from "next/link";
import { FreshnessIndicator } from "@/components/common/badges";
import { EmptyState } from "@/components/common/empty-state";
import { PhotoHeader } from "@/components/common/section";
import { TRANSPORT_PHOTOS } from "@/content/transport-media";
import { AlertCard, RouteCard } from "@/components/cards/transport-card";
import { getRoutes, getTransportAlerts, getTransportSummary } from "@/lib/data/transport";
import { breadcrumbJsonLd, JsonLdScript } from "@/lib/seo/jsonld";
import { buildMetadata } from "@/lib/seo/metadata";
import { cn } from "@/lib/utils";

export const metadata = buildMetadata({
  title: "Autobuses de Castellón: líneas urbanas e interurbanas",
  description: "Líneas de autobús urbano (TUCS) e interurbano desde Castelló a Benicàssim, Vila-real, Almassora, Borriol, Onda, Vinaròs y València con horarios programados y avisos.",
  path: "/transporte/autobuses",
});

export default async function BusesPage({ searchParams }: PageProps<"/transporte/autobuses">) {
  const sp = await searchParams;
  const muni = typeof sp.municipio === "string" ? sp.municipio : undefined;
  const [routes, alerts, summary] = await Promise.all([getRoutes().catch(() => []), getTransportAlerts("URBANO"), getTransportSummary().catch(() => null)]);
  const urban = routes.filter((r) => r.kind === "URBANO");
  const inter = routes.filter((r) => r.kind === "INTERURBANO").filter((r) => !muni || r.municipalities.includes(muni));
  const munis = [...new Set(routes.filter((r) => r.kind === "INTERURBANO").flatMap((r) => r.municipalities))].sort();
  return (
    <>
      <JsonLdScript data={breadcrumbJsonLd([{ name: "Inicio", href: "/" }, { name: "Transporte", href: "/transporte" }, { name: "Autobuses", href: "/transporte/autobuses" }])} />
      <PhotoHeader eyebrow="Transporte" title="Autobuses en Castellón" subtitle="Urbano TUCS con tiempo real e interurbanos de la provincia." photo={TRANSPORT_PHOTOS.bus}>
        <div className="-mx-4 flex gap-2 overflow-x-auto px-4 scrollbar-none sm:mx-0 sm:flex-wrap sm:px-0">
          <Link href="/transporte/autobuses" className={cn("shrink-0 rounded-full px-3 py-1 text-xs font-medium backdrop-blur", !muni ? "bg-white text-sea-deep" : "bg-white/15 text-white hover:bg-white/25")}>Todos</Link>
          {munis.map((m) => (
            <Link key={m} href={`/transporte/autobuses?municipio=${encodeURIComponent(m)}`} className={cn("shrink-0 rounded-full px-3 py-1 text-xs font-medium backdrop-blur", muni === m ? "bg-white text-sea-deep" : "bg-white/15 text-white hover:bg-white/25")}>{m}</Link>
          ))}
        </div>
      </PhotoHeader>
      <div className="container-app space-y-8">
        <section>
          <h2 className="mb-2 text-lg font-semibold">Urbano · TUCS</h2>
          {alerts.length ? <div className="mb-3 grid gap-2 md:grid-cols-2">{alerts.slice(0, 4).map((a) => <AlertCard key={a.id} alert={a} />)}</div> : null}
          {urban.length ? (
            <div className="grid gap-2 md:grid-cols-2">{urban.map((r) => <RouteCard key={r.id} route={r} />)}</div>
          ) : (
            <EmptyState title="Horarios urbanos pendientes" description="No existe todavía un feed GTFS abierto del autobús urbano de Castelló sin registro previo. Configura URBAN_GTFS_URL cuando dispongas de la URL del NAP. Consulta horarios oficiales en tucs.es.">
              <a href="https://www.tucs.es/herramientas-de-viaje/horarios-y-rutas/" target="_blank" rel="noopener noreferrer" className="text-sm font-semibold text-sea underline">Horarios y rutas en tucs.es</a>
            </EmptyState>
          )}
        </section>
        <section>
          <h2 className="mb-2 text-lg font-semibold">Interurbano {muni ? `· ${muni}` : ""}</h2>
          {inter.length ? <div className="grid gap-2 md:grid-cols-2">{inter.map((r) => <RouteCard key={r.id} route={r} />)}</div> : <EmptyState title="Sin líneas para este filtro" />}
        </section>
        <FreshnessIndicator date={summary?.feedsUpdatedAt} sourceName="Generalitat Valenciana (GTFS, CC-BY) · TUCS" sourceUrl="https://dadesobertes.gva.es/es/dataset/tra-hyr-atmv-horaris-i-rutes" />
      </div>
    </>
  );
}
