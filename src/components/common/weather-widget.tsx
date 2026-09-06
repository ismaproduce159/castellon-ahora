import Link from "next/link";
import { Warning as AlertTriangle, Cloud, CloudRain as CloudDrizzle, CloudFog, CloudLightning, CloudRain, CloudSnow, CloudSun, Drop as Droplets, Sun, Waves, Wind } from "@phosphor-icons/react/dist/ssr";
import { FreshnessIndicator } from "@/components/common/badges";
import { Unavailable } from "@/components/common/empty-state";
import type { WeatherSnapshot } from "@/lib/schemas";
import { formatDate } from "@/lib/time";
import { cn } from "@/lib/utils";

export function skyIcon(sky: string | null | undefined, className = "size-6") {
  const s = (sky ?? "").toLowerCase();
  const props = { className, "aria-hidden": true as const };
  if (/tormenta/.test(s)) return <CloudLightning {...props} />;
  if (/nieve/.test(s)) return <CloudSnow {...props} />;
  if (/llovizna/.test(s)) return <CloudDrizzle {...props} />;
  if (/lluvia|chubasco/.test(s)) return <CloudRain {...props} />;
  if (/niebla|bruma|calima/.test(s)) return <CloudFog {...props} />;
  if (/cubierto|muy nuboso/.test(s)) return <Cloud {...props} />;
  if (/nub|intervalos|parcial/.test(s)) return <CloudSun {...props} />;
  return <Sun {...props} />;
}

export function WeatherWidget({ weather, compact = false, className }: { weather: WeatherSnapshot | null; compact?: boolean; className?: string }) {
  if (!weather) return <Unavailable what="Información meteorológica" source="AEMET / Open-Meteo" className={className} />;
  const today = weather.days[0];
  const temp = weather.current_temp ?? today?.temp_max ?? null;
  const sky = weather.current_sky ?? today?.sky ?? null;
  return (
    <Link href="/tiempo" className={cn("block rounded-2xl gradient-sea p-4 text-white shadow-md transition hover:brightness-105", className)}>
      <div className="flex items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <div className="rounded-xl bg-white/15 p-2">{skyIcon(sky, "size-8")}</div>
          <div>
            <p className="text-3xl leading-none font-semibold">{temp !== null ? `${Math.round(temp)}°` : "—"}</p>
            <p className="mt-1 text-sm text-white/85">{sky ?? "Sin datos"}</p>
          </div>
        </div>
        {today ? (
          <div className="text-right text-sm text-white/85">
            <p>
              <span className="font-semibold text-white">{today.temp_max !== null ? `${Math.round(today.temp_max)}°` : "—"}</span> / {today.temp_min !== null ? `${Math.round(today.temp_min)}°` : "—"}
            </p>
            <p className="inline-flex items-center gap-1">
              <Droplets className="size-3.5" aria-hidden /> {today.rain_probability !== null ? `${today.rain_probability} %` : "—"}
            </p>
          </div>
        ) : null}
      </div>
      {weather.warnings.length ? (
        <p className={cn("mt-3 inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-semibold", weather.warnings[0].level === "rojo" ? "bg-red-600" : weather.warnings[0].level === "naranja" ? "bg-orange-500" : "bg-yellow-400 text-black")}>
          <AlertTriangle className="size-3.5" aria-hidden /> Aviso {weather.warnings[0].level}: {weather.warnings[0].phenomenon.split(" — ")[0]}
        </p>
      ) : null}
      {!compact ? (
        <div className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-white/85">
          {weather.current_wind_kmh !== null ? (
            <span className="inline-flex items-center gap-1">
              <Wind className="size-3.5" aria-hidden /> {Math.round(weather.current_wind_kmh)} km/h {weather.current_wind_direction ?? ""}
            </span>
          ) : null}
          {weather.sea?.wave_height_m != null ? (
            <span className="inline-flex items-center gap-1">
              <Waves className="size-3.5" aria-hidden /> Mar: olas {weather.sea.wave_height_m.toFixed(1)} m{weather.sea.sea_temp != null ? ` · ${Math.round(weather.sea.sea_temp)}°` : ""}
            </span>
          ) : null}
          {weather.days.slice(1, 4).map((d) => (
            <span key={d.date} className="inline-flex items-center gap-1">
              {formatDate(d.date, "es", { weekday: "short" })} {d.temp_max !== null ? Math.round(d.temp_max) : "—"}°
            </span>
          ))}
        </div>
      ) : null}
      <FreshnessIndicator date={weather.fetched_at} sourceName={weather.source_name} className="mt-2 text-white/75 [&_*]:text-white/75" />
    </Link>
  );
}
