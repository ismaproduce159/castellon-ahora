import Link from "next/link";
import { cache } from "react";
import { ArrowRight, CalendarBlank, Drop, Tag, WhatsappLogo } from "@phosphor-icons/react/dist/ssr";
import { EventCard } from "@/components/cards/event-card";
import { PromotionCard } from "@/components/cards/promotion-card";
import { FreshnessIndicator } from "@/components/common/badges";
import { EmptyState } from "@/components/common/empty-state";
import { CardGrid, PhotoHeader } from "@/components/common/section";
import { ShareButton } from "@/components/common/share-button";
import { skyIcon } from "@/components/common/weather-widget";
import { APP_URL } from "@/lib/config";
import { getEventsLastSync, getWeekendEvents } from "@/lib/data/events";
import { listActivePromotions } from "@/lib/data/promotions";
import { getWeather } from "@/lib/data/weather";
import { breadcrumbJsonLd, JsonLdScript } from "@/lib/seo/jsonld";
import { buildMetadata } from "@/lib/seo/metadata";
import { buildWeekendShareText, eventsOnDay, formatWeekendRange, weekendDays, whatsappShareUrl } from "@/lib/share/weekend";
import { formatDate, getTodayInCastellon } from "@/lib/time";
import { cn } from "@/lib/utils";

const PATH = "/eventos-este-fin-de-semana";
const TITLE = "Qué hacer este fin de semana en Castellón";

/** Plaça Major y Ayuntamiento de Castelló (Joanbanjo, CC BY-SA 3.0, Wikimedia Commons). */
const PHOTO = {
  url: "/media/a33c648e967e24d2.webp",
  alt: "Plaça Major de Castelló de la Plana con el Ayuntamiento y la fuente",
  credit: "Joanbanjo · CC BY-SA 3.0 · Wikimedia Commons",
  credit_url: "https://commons.wikimedia.org/wiki/File:Pla%C3%A7a_Major_de_Castell%C3%B3_de_la_Plana_i_ajuntament.JPG",
};

/** Datos de la landing, compartidos entre metadata y página dentro de la misma petición. */
const loadWeekend = cache(async () => {
  const { today, weekend } = getTodayInCastellon();
  const days = weekendDays(weekend);
  const [events, weather, promotions, lastSync] = await Promise.all([
    getWeekendEvents(60).catch(() => []),
    getWeather().catch(() => null),
    listActivePromotions({ limit: 3 }).catch(() => []),
    getEventsLastSync().catch(() => null),
  ]);
  const forecast = (date: string) => weather?.days.find((d) => d.date === date);
  const range = formatWeekendRange(weekend);
  const shareText = buildWeekendShareText({ weekend, events, saturday: forecast(days.saturday), sunday: forecast(days.sunday), promotions: promotions.length, url: `${APP_URL}${PATH}` });
  const visibleDays = [
    { date: days.friday, label: "Viernes" },
    { date: days.saturday, label: "Sábado" },
    { date: days.sunday, label: "Domingo" },
  ]
    .filter((d) => d.date >= today)
    .map((d) => ({ ...d, events: eventsOnDay(events, d.date).length, weather: forecast(d.date) }));
  return { weekend, range, events, weather, promotions, lastSync, shareText, visibleDays };
});

export async function generateMetadata() {
  const { range, events, promotions } = await loadWeekend();
  const parts = [events.length === 1 ? "1 evento de la agenda oficial" : `${events.length} eventos de la agenda oficial`, "el tiempo del sábado y domingo"];
  if (promotions.length) parts.push("promociones exclusivas");
  return buildMetadata({
    title: `${TITLE} (${range})`,
    description: `Planes del ${range} en Castellón: ${parts.join(", ")}. Viernes, sábado y domingo con fuentes oficiales, listo para compartir por WhatsApp.`,
    path: PATH,
    image: `${APP_URL}${PHOTO.url}`,
    noIndex: events.length < 3,
  });
}

export default async function Page() {
  const { range, events, weather, promotions, lastSync, shareText, visibleDays } = await loadWeekend();
  const hasForecast = visibleDays.some((d) => d.weather);
  return (
    <>
      <JsonLdScript data={breadcrumbJsonLd([{ name: "Inicio", href: "/" }, { name: TITLE, href: PATH }])} />
      <PhotoHeader eyebrow={`Fin de semana · ${range}`} title={TITLE} subtitle="Agenda oficial, previsión del sábado y domingo y promociones para enseñar en el móvil. Todo en una página para pasar al grupo." photo={PHOTO}>
        <div className="flex flex-wrap items-center gap-2">
          <a href={whatsappShareUrl(shareText)} target="_blank" rel="noopener noreferrer" className="btn btn-primary bg-[#25D366] text-white shadow-[0_6px_16px_-6px_rgba(37,211,102,0.7)]">
            <WhatsappLogo size={18} weight="fill" aria-hidden /> Compartir por WhatsApp
          </a>
          <ShareButton title={TITLE} text={shareText} path={PATH} className="h-11 border-white/30 bg-white/10 px-4 text-white hover:bg-white/20" />
        </div>
      </PhotoHeader>

      <div className="container-app space-y-10 py-6 sm:py-8">
        <section aria-labelledby="dias">
          <h2 id="dias" className="sr-only">Resumen por día</h2>
          <ul className={cn("grid gap-3", visibleDays.length === 3 ? "grid-cols-3" : visibleDays.length === 2 ? "grid-cols-2" : "grid-cols-1")}>
            {visibleDays.map((d) => (
              <li key={d.date} className="min-w-0 rounded-2xl bg-card p-2.5 ring-1 ring-foreground/[0.07] shadow-sm sm:p-4">
                <p className="text-[11px] font-semibold tracking-widest text-sun-ink uppercase sm:text-xs">{d.label}</p>
                <p className="text-xs text-muted-foreground sm:text-sm">
                  <span className="sm:hidden">{formatDate(d.date, "es", { day: "numeric", month: "short" })}</span>
                  <span className="hidden sm:inline">{formatDate(d.date, "es", { day: "numeric", month: "long" })}</span>
                </p>
                {d.weather ? (
                  <div className="mt-2 flex flex-col gap-1 text-sea sm:flex-row sm:items-center sm:gap-2">
                    {skyIcon(d.weather.sky, "size-6 shrink-0 sm:size-7")}
                    <div className="min-w-0 leading-tight">
                      <p className="text-sm font-semibold text-foreground sm:text-base">
                        {d.weather.temp_max !== null ? Math.round(d.weather.temp_max) : "—"}°<span className="font-normal text-muted-foreground">/{d.weather.temp_min !== null ? Math.round(d.weather.temp_min) : "—"}°</span>
                      </p>
                      <p className="line-clamp-2 text-[11px] text-muted-foreground sm:text-xs">
                        {d.weather.sky ?? "Sin previsión"}
                        {d.weather.rain_probability !== null ? <span className="ml-1 inline-flex items-center gap-0.5 whitespace-nowrap"><Drop size={11} weight="fill" aria-hidden /> {d.weather.rain_probability} %</span> : null}
                      </p>
                    </div>
                  </div>
                ) : (
                  <p className="mt-2 text-[11px] text-muted-foreground sm:text-xs">Sin previsión todavía</p>
                )}
                <p className="mt-2 text-xs font-medium sm:text-sm"><CalendarBlank size={14} weight="duotone" className="mr-1 inline text-coral" aria-hidden />{d.events === 1 ? "1 evento" : `${d.events} eventos`}</p>
              </li>
            ))}
          </ul>
          {hasForecast && weather ? <FreshnessIndicator date={weather.fetched_at} sourceName={weather.source_name} sourceUrl={weather.source_url} className="mt-2" /> : null}
        </section>

        <section id="agenda" aria-labelledby="agenda-titulo">
          <div className="mb-3 flex items-end justify-between gap-4">
            <h2 id="agenda-titulo" className="text-2xl font-semibold sm:text-3xl">Agenda del fin de semana</h2>
            <Link href="/eventos?when=weekend" className="inline-flex shrink-0 items-center gap-1 text-sm font-medium text-sea hover:underline">Filtrar <ArrowRight className="size-4" aria-hidden /></Link>
          </div>
          {events.length ? <CardGrid>{events.map((e, i) => <EventCard key={e.id} event={e} priority={i < 3} />)}</CardGrid> : <EmptyState title="Sin eventos en la agenda oficial para estas fechas" description="Consulta la agenda completa o vuelve más tarde: se actualiza cada día desde Castelló Turismo." />}
          <FreshnessIndicator date={lastSync} sourceName="Castelló Turismo" sourceUrl="https://castellonturismo.org/agenda/" className="mt-2" />
        </section>

        {promotions.length ? (
          <section aria-labelledby="promos-titulo">
            <div className="mb-3 flex items-end justify-between gap-4">
              <div>
                <h2 id="promos-titulo" className="inline-flex items-center gap-2 text-2xl font-semibold sm:text-3xl"><Tag size={24} weight="duotone" className="text-pine" aria-hidden /> Promociones para el finde</h2>
                <p className="mt-0.5 text-sm text-muted-foreground">Solo enseñando Castellón Ahora en el local</p>
              </div>
              <Link href="/promociones" className="inline-flex shrink-0 items-center gap-1 text-sm font-medium text-sea hover:underline">Ver todas <ArrowRight className="size-4" aria-hidden /></Link>
            </div>
            <CardGrid>{promotions.map((p) => <PromotionCard key={p.id} promotion={p} />)}</CardGrid>
          </section>
        ) : null}

        <nav aria-label="Relacionado" className="flex flex-wrap gap-2 text-sm">
          {[["/eventos", "Toda la agenda"], ["/eventos?free=1", "Planes gratis"], ["/tiempo", "El tiempo en Castellón"], ["/restaurantes", "Dónde comer"], ["/playas", "Playas"], ["/transporte", "Cómo moverte"]].map(([href, label]) => (
            <Link key={href} href={href} className="rounded-full bg-muted px-3 py-1.5 hover:bg-muted/70">{label}</Link>
          ))}
        </nav>
      </div>
    </>
  );
}
