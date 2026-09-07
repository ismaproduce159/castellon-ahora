import Link from "next/link";
import { Cloud, CloudFog, CloudLightning, CloudRain, CloudSnow, CloudSun, Drop, Sun, Warning, Waves, Wind } from "@phosphor-icons/react/dist/ssr";
import { FreshnessIndicator } from "@/components/common/badges";
import { Unavailable } from "@/components/common/empty-state";
import type { WeatherSnapshot } from "@/lib/schemas";
import { formatDate } from "@/lib/time";
import { cn } from "@/lib/utils";

export function skyIcon(sky: string | null | undefined, className = "size-6") {
  const s = (sky ?? "").toLowerCase();
  const props = { className, "aria-hidden": true as const, weight: "duotone" as const };
  if (/tormenta/.test(s)) return <CloudLightning {...props} />;
  if (/nieve/.test(s)) return <CloudSnow {...props} />;
  if (/llovizna|lluvia|chubasco/.test(s)) return <CloudRain {...props} />;
  if (/niebla|bruma|calima/.test(s)) return <CloudFog {...props} />;
  if (/cubierto|muy nuboso/.test(s)) return <Cloud {...props} />;
  if (/nub|intervalos|parcial/.test(s)) return <CloudSun {...props} />;
  return <Sun {...props} />;
}

/** Degradado según el cielo: despejado dorado/azul, nubes azul grisáceo, lluvia azul profundo, noche índigo. */
function skyGradient(sky: string | null | undefined, hour: number): string {
  const s = (sky ?? "").toLowerCase();
  const night = hour < 7 || hour >= 21;
  if (night) return "from-[#1b2340] via-[#233355] to-[#2e4a6b]";
  if (/tormenta|lluvia|chubasco|llovizna/.test(s)) return "from-[#274b6d] via-[#2f6083] to-[#4a7fa5]";
  if (/cubierto|muy nuboso|niebla|bruma/.test(s)) return "from-[#4d6478] via-[#6b8399] to-[#93a6b8]";
  if (/nub|intervalos|parcial/.test(s)) return "from-[#2a6f97] via-[#3f8fbf] to-[#e9b949]";
  return "from-[#1d6fa5] via-[#3d9ad1] to-[#f2b134]";
}

/**
 * Tarjeta del tiempo: temperatura grande, cielo, máxima/mínima, viento, mar y una tira de próximos días.
 * Fondo con degradado según el cielo y la hora. Enlaza a /tiempo.
 */
export function WeatherWidget({ weather, compact = false, className }: { weather: WeatherSnapshot | null; compact?: boolean; className?: string }) {
  if (!weather) return <Unavailable what="Información meteorológica" source="AEMET / Open-Meteo" className={className} />;
  const today = weather.days[0];
  const temp = weather.current_temp ?? today?.temp_max ?? null;
  const sky = weather.current_sky ?? today?.sky ?? null;
  const hour = new Date().toLocaleString("es-ES", { timeZone: "Europe/Madrid", hour: "2-digit", hourCycle: "h23" });
  const gradient = skyGradient(sky, Number(hour));
  const warning = weather.warnings[0];
  return (
    <Link href="/tiempo" className={cn("group relative block overflow-hidden rounded-3xl bg-gradient-to-br p-5 text-white shadow-lg ring-1 ring-black/5 transition hover:shadow-xl", gradient, className)}>
      <div className="pointer-events-none absolute -top-10 -right-10 size-44 rounded-full bg-white/10 blur-2xl" aria-hidden />
      <div className="flex items-start justify-between gap-4">
        <div>
          <p className="text-xs font-semibold tracking-widest text-white/70 uppercase">Ahora en Castelló</p>
          <div className="mt-1 flex items-end gap-1">
            <span className="font-heading text-6xl leading-none font-semibold tracking-tight">{temp !== null ? Math.round(temp) : "—"}</span>
            <span className="mb-2 text-2xl font-medium text-white/80">°</span>
          </div>
          <p className="mt-1 text-base font-medium text-white/90">{sky ?? "Sin datos"}</p>
        </div>
        <div className="flex flex-col items-end gap-2">
          <div className="rounded-2xl bg-white/15 p-2.5 backdrop-blur">{skyIcon(sky, "size-12")}</div>
          {today ? (
            <p className="text-sm text-white/85">
              <span className="font-semibold text-white">{today.temp_max !== null ? Math.round(today.temp_max) : "—"}°</span> / {today.temp_min !== null ? Math.round(today.temp_min) : "—"}°
              {today.rain_probability !== null ? <span className="ml-2 inline-flex items-center gap-0.5"><Drop size={12} weight="fill" aria-hidden /> {today.rain_probability} %</span> : null}
            </p>
          ) : null}
        </div>
      </div>
      {warning ? (
        <p className={cn("mt-3 inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-semibold", warning.level === "rojo" ? "bg-red-600" : warning.level === "naranja" ? "bg-orange-500" : "bg-yellow-400 text-black")}>
          <Warning size={14} weight="fill" aria-hidden /> Aviso {warning.level}: {warning.phenomenon.split(" — ")[0]}
        </p>
      ) : null}
      <div className="mt-4 flex flex-wrap gap-2 text-xs">
        {weather.current_wind_kmh !== null ? <span className="inline-flex items-center gap-1 rounded-full bg-white/15 px-2.5 py-1 backdrop-blur"><Wind size={14} aria-hidden /> {Math.round(weather.current_wind_kmh)} km/h {weather.current_wind_direction ?? ""}</span> : null}
        {weather.sea?.wave_height_m != null ? <span className="inline-flex items-center gap-1 rounded-full bg-white/15 px-2.5 py-1 backdrop-blur"><Waves size={14} aria-hidden /> Mar {weather.sea.wave_height_m.toFixed(1)} m{weather.sea.sea_temp != null ? ` · agua ${Math.round(weather.sea.sea_temp)}°` : ""}</span> : null}
        {weather.current_humidity !== null ? <span className="inline-flex items-center gap-1 rounded-full bg-white/15 px-2.5 py-1 backdrop-blur"><Drop size={14} aria-hidden /> {Math.round(weather.current_humidity)} %</span> : null}
      </div>
      {!compact && weather.days.length > 1 ? (
        <ul className="mt-4 grid grid-cols-4 gap-2 border-t border-white/15 pt-3 sm:grid-cols-6">
          {weather.days.slice(1, 7).map((d, i) => (
            <li key={d.date} className={cn("flex flex-col items-center gap-0.5 text-center", i >= 3 && "hidden sm:flex")}>
              <span className="text-[11px] text-white/75 capitalize">{formatDate(d.date, "es", { weekday: "short" })}</span>
              {skyIcon(d.sky, "size-5")}
              <span className="text-xs font-semibold">{d.temp_max !== null ? Math.round(d.temp_max) : "—"}°<span className="font-normal text-white/70"> {d.temp_min !== null ? Math.round(d.temp_min) : "—"}°</span></span>
            </li>
          ))}
        </ul>
      ) : null}
      <FreshnessIndicator date={weather.fetched_at} sourceName={weather.source_name} className="mt-3 text-white/70 [&_*]:text-white/70" />
    </Link>
  );
}
