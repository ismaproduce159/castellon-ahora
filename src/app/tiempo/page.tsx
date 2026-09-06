import { Drop as Droplets, Sun, Waves, Wind } from "@phosphor-icons/react/dist/ssr";
import { FreshnessIndicator } from "@/components/common/badges";
import { Unavailable } from "@/components/common/empty-state";
import { PageHeader } from "@/components/common/section";
import { skyIcon } from "@/components/common/weather-widget";
import { getWeather } from "@/lib/data/weather";
import { breadcrumbJsonLd, JsonLdScript } from "@/lib/seo/jsonld";
import { buildMetadata } from "@/lib/seo/metadata";
import { formatDate, formatDateTime } from "@/lib/time";

export const metadata = buildMetadata({
  title: "El tiempo en Castellón hoy y previsión a 7 días",
  description: "Previsión meteorológica oficial (AEMET) para Castelló de la Plana: temperatura, cielo, lluvia, viento, humedad, avisos y estado del mar en el Grao.",
  path: "/tiempo",
});

export default async function WeatherPage() {
  const weather = await getWeather();
  return (
    <>
      <JsonLdScript data={breadcrumbJsonLd([{ name: "Inicio", href: "/" }, { name: "El tiempo", href: "/tiempo" }])} />
      <PageHeader eyebrow="Meteorología" title="El tiempo en Castellón" subtitle="Previsión municipal y estado del mar." />
      <div className="container-app space-y-6">
        {!weather ? (
          <Unavailable what="Información meteorológica" source="AEMET / Open-Meteo" />
        ) : (
          <>
            <div className="rounded-3xl gradient-sea p-6 text-white">
              <div className="flex flex-col gap-5 sm:flex-row sm:flex-wrap sm:items-center sm:gap-6">
                <div className="flex items-center gap-4">
                  <div className="rounded-2xl bg-white/15 p-3">{skyIcon(weather.current_sky ?? weather.days[0]?.sky, "size-12")}</div>
                  <div>
                    <p className="text-5xl leading-none font-semibold">{weather.current_temp !== null ? `${Math.round(weather.current_temp)}°` : weather.days[0]?.temp_max !== null ? `${Math.round(weather.days[0].temp_max)}°` : "—"}</p>
                    <p className="mt-1 text-white/85">{weather.current_sky ?? weather.days[0]?.sky ?? "—"}</p>
                  </div>
                </div>
                <dl className="grid w-full grid-cols-2 gap-x-4 gap-y-3 border-t border-white/15 pt-4 text-sm sm:w-auto sm:flex-1 sm:grid-cols-4 sm:border-0 sm:pt-0">
                  <div><dt className="inline-flex items-center gap-1 text-white/70"><Wind className="size-3.5" aria-hidden /> Viento</dt><dd className="font-semibold">{weather.current_wind_kmh !== null ? `${Math.round(weather.current_wind_kmh)} km/h ${weather.current_wind_direction ?? ""}` : "—"}</dd></div>
                  <div><dt className="inline-flex items-center gap-1 text-white/70"><Droplets className="size-3.5" aria-hidden /> Humedad</dt><dd className="font-semibold">{weather.current_humidity !== null ? `${Math.round(weather.current_humidity)} %` : "—"}</dd></div>
                  <div><dt className="inline-flex items-center gap-1 text-white/70"><Sun className="size-3.5" aria-hidden /> UV máx.</dt><dd className="font-semibold">{weather.days[0]?.uv_index ?? "—"}</dd></div>
                  <div><dt className="inline-flex items-center gap-1 text-white/70"><Waves className="size-3.5" aria-hidden /> Mar (Grao)</dt><dd className="font-semibold">{weather.sea?.wave_height_m != null ? `Olas ${weather.sea.wave_height_m.toFixed(1)} m${weather.sea.sea_temp != null ? ` · ${Math.round(weather.sea.sea_temp)}°` : ""}` : "—"}</dd></div>
                </dl>
              </div>
            </div>
            {weather.warnings.length ? (
              <div className="space-y-2">{weather.warnings.map((w, i) => <div key={i} className="rounded-2xl border border-coral/40 bg-coral/10 p-3 text-sm"><strong className="capitalize">Aviso {w.level}</strong>: {w.phenomenon}{w.valid_from || w.valid_until ? <span className="block text-xs text-muted-foreground">{w.valid_from ? `Desde ${formatDateTime(w.valid_from)}` : ""}{w.valid_until ? ` hasta ${formatDateTime(w.valid_until)}` : ""} · <a href={w.source_url ?? "#"} target="_blank" rel="noopener noreferrer" className="underline">Fuente: AEMET vía Meteoalarm</a></span> : null}</div>)}</div>
            ) : null}
            <section>
              <h2 className="mb-2 text-lg font-semibold">Previsión 7 días</h2>
              <ul className="grid gap-2 sm:grid-cols-2 lg:grid-cols-4">
                {weather.days.map((d) => (
                  <li key={d.date} className="flex items-center gap-3 rounded-2xl bg-card p-3 ring-1 ring-foreground/[0.07] shadow-sm">
                    <div className="text-sea">{skyIcon(d.sky, "size-8")}</div>
                    <div className="min-w-0 flex-1">
                      <p className="text-sm font-semibold capitalize">{formatDate(d.date, "es", { weekday: "long", day: "numeric" })}</p>
                      <p className="truncate text-xs text-muted-foreground">{d.sky ?? "—"}</p>
                    </div>
                    <div className="text-right text-sm">
                      <p><span className="font-semibold">{d.temp_max !== null ? Math.round(d.temp_max) : "—"}°</span> <span className="text-muted-foreground">{d.temp_min !== null ? Math.round(d.temp_min) : "—"}°</span></p>
                      <p className="text-xs text-muted-foreground">💧 {d.rain_probability ?? "—"} %{d.wind_kmh !== null ? ` · ${Math.round(d.wind_kmh)} km/h` : ""}</p>
                    </div>
                  </li>
                ))}
              </ul>
            </section>
            <FreshnessIndicator date={weather.fetched_at} sourceName={`${weather.source_name}${weather.sea ? ` · Mar: ${weather.sea.source}` : ""}`} sourceUrl={weather.source_url} />
            <p className="text-xs text-muted-foreground">{weather.source_name === "AEMET" ? "© AEMET. Predicción elaborada por la Agencia Estatal de Meteorología." : "Datos de Open-Meteo.com (CC-BY 4.0). Se usará AEMET como fuente principal cuando esté configurada la API key."}</p>
          </>
        )}
      </div>
    </>
  );
}
