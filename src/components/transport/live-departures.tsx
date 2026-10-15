"use client";
import { useEffect, useState } from "react";
import { RouteChip } from "@/components/cards/transport-card";
import type { Departure } from "@/lib/schemas";
import { cn } from "@/lib/utils";

interface Payload { items: Departure[]; realtime: boolean; attribution: string | null; generated_at?: string; future_day?: boolean; future_reason?: "later_today" | "ended" | "no_service" | null; service_date?: string }

/** Segundos desde medianoche en hora de Madrid (misma referencia que las salidas GTFS). */
function nowSecondsMadrid(): number {
  const parts = new Intl.DateTimeFormat("es-ES", { timeZone: "Europe/Madrid", hour: "2-digit", minute: "2-digit", second: "2-digit", hourCycle: "h23" }).formatToParts(new Date());
  const get = (t: string) => Number(parts.find((p) => p.type === t)?.value ?? 0);
  return get("hour") * 3600 + get("minute") * 60 + get("second");
}

/** Destino a mostrar: el headsign del GTFS o, si falta (Renfe), el final del nombre de la ruta «A – B». */
export function destinationOf(d: Pick<Departure, "headsign" | "route_long_name">): string {
  if (d.headsign) return d.headsign;
  const parts = d.route_long_name.split(/\s+[-–]\s*|\s*[-–]\s+/).map((x) => x.trim()).filter(Boolean);
  return parts.length > 1 ? parts[parts.length - 1] : d.route_long_name;
}

export function delayLabel(d: Departure): { text: string; tone: "ok" | "late" | "early" | "cancel" | "none" } {
  if (d.cancelled) return { text: "Cancelado", tone: "cancel" };
  if (!d.realtime || d.delay_seconds === null) return { text: "", tone: "none" };
  const m = Math.round(d.delay_seconds / 60);
  if (m <= 0 && m > -2) return { text: "Puntual", tone: "ok" };
  if (m < 0) return { text: `${Math.abs(m)} min antes`, tone: "early" };
  return { text: `+${m} min`, tone: "late" };
}

const TONE: Record<string, string> = { ok: "bg-pine/15 text-pine", late: "bg-sun/20 text-sun-ink", early: "bg-sea/10 text-sea", cancel: "bg-destructive/10 text-destructive line-through", none: "" };

/**
 * Próximas salidas con refresco automático (30 s) y cuenta atrás. Parte del HTML servido en servidor,
 * así funciona sin JavaScript y para los buscadores; con JavaScript se convierte en un panel en directo.
 */
function formatServiceDate(iso: string): string {
  const [y, m, d] = iso.split("-").map(Number);
  return new Intl.DateTimeFormat("es-ES", { weekday: "long", day: "numeric", month: "long", timeZone: "Europe/Madrid" }).format(new Date(Date.UTC(y, m - 1, d, 12)));
}

export function LiveDepartures({ stopId, initial, initialRealtime, attribution, initialFutureDay = false, initialFutureReason = null, initialServiceDate, operatorUrl, refreshMs = 30_000, limit }: { stopId: string; initial: Departure[]; initialRealtime: boolean; attribution: string | null; initialFutureDay?: boolean; initialFutureReason?: "later_today" | "ended" | "no_service" | null; initialServiceDate?: string; operatorUrl?: string | null; refreshMs?: number; /** Máximo de salidas a mostrar (p. ej. 3 en la portada) */ limit?: number }) {
  const [data, setData] = useState<Payload>({ items: initial, realtime: initialRealtime, attribution, future_day: initialFutureDay, future_reason: initialFutureReason, service_date: initialServiceDate });
  const [now, setNow] = useState<number | null>(null);
  const [updatedAt, setUpdatedAt] = useState<number | null>(null);
  const [clock, setClock] = useState<number | null>(null);
  useEffect(() => {
    let alive = true;
    const tick = () => {
      setNow(nowSecondsMadrid());
      setClock(Date.now());
    };
    const load = async () => {
      try {
        const res = await fetch(`/api/transport/stops/${encodeURIComponent(stopId)}/departures`, { cache: "no-store" });
        if (!res.ok) return;
        const json = (await res.json()) as Payload;
        if (!alive) return;
        setData(json);
        const t = Date.now();
        setUpdatedAt(t);
        setClock(t);
      } catch {
        /* se mantiene la última respuesta */
      }
    };
    const t1 = setInterval(tick, 15_000);
    const t2 = setInterval(load, refreshMs);
    const onVisible = () => {
      if (document.visibilityState === "visible") {
        tick();
        void load();
      }
    };
    document.addEventListener("visibilitychange", onVisible);
    // Primer tick tras montar (evita discrepancias de hidratación con la hora del servidor)
    const t0 = setTimeout(() => {
      tick();
      void load();
    }, 0);
    return () => {
      alive = false;
      clearTimeout(t0);
      clearInterval(t1);
      clearInterval(t2);
      document.removeEventListener("visibilitychange", onVisible);
    };
  }, [stopId, refreshMs]);

  const futureDay = Boolean(data.future_day && data.service_date);
  const upcoming = futureDay ? data.items : data.items.filter((d) => now === null || (d.expected_seconds ?? d.seconds) >= now - 60);
  const items = limit ? upcoming.slice(0, limit) : upcoming;
  return (
    <div>
      {futureDay ? (
        <div className={cn("mb-3 rounded-2xl border p-3 text-sm", data.future_reason === "ended" || data.future_reason === "later_today" ? "border-border bg-muted/60" : "border-sun/40 bg-sun/10")}>
          {data.future_reason === "later_today" ? (
            <>
              <p className="font-medium">Sin salidas en las próximas horas.</p>
              <p className="mt-0.5 text-muted-foreground">Las siguientes de hoy:</p>
            </>
          ) : data.future_reason === "ended" ? (
            <>
              <p className="font-medium">El servicio de hoy ya ha terminado en esta parada.</p>
              <p className="mt-0.5 text-muted-foreground">Primeras salidas de <strong className="text-foreground">{formatServiceDate(data.service_date!)}</strong>:</p>
            </>
          ) : (
            <>
              <p className="font-medium">Hoy el horario oficial no recoge servicio en esta parada.</p>
              <p className="mt-0.5 text-muted-foreground">
                El feed abierto del operador no incluye salidas para hoy; es posible que el servicio circule con un horario que no está publicado en abierto. Mostramos el próximo día con horario: <strong className="text-foreground">{formatServiceDate(data.service_date!)}</strong>.
                {operatorUrl ? <> Comprueba el horario de hoy en la <a href={operatorUrl} target="_blank" rel="noopener noreferrer" className="underline">web del operador</a>.</> : null}
              </p>
            </>
          )}
        </div>
      ) : null}
      <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-muted-foreground">
        <span className={cn("inline-flex items-center gap-1.5 rounded-full px-2 py-0.5 font-medium", data.realtime ? "bg-pine/15 text-pine" : "bg-muted")}>
          <span className={cn("size-1.5 rounded-full", data.realtime ? "bg-pine animate-pulse" : "bg-muted-foreground/50")} aria-hidden />
          {data.realtime ? `Tiempo real · ${data.attribution ?? "operador"}` : "Horario programado"}
        </span>
        {updatedAt && clock ? <span>Actualizado hace {Math.max(0, Math.round((clock - updatedAt) / 1000))} s</span> : null}
      </div>
      {items.length ? (
        <ul className="mt-3 divide-y divide-border overflow-hidden rounded-2xl bg-card ring-1 ring-foreground/[0.07] shadow-sm">
          {items.map((d) => {
            const ref = d.expected_seconds ?? d.seconds;
            const minutes = now === null ? null : Math.round((ref - now) / 60);
            const label = delayLabel(d);
            return (
              <li key={`${d.trip_id}-${d.seconds}`} className={cn("flex items-center gap-3 px-3 py-2.5", d.cancelled && "opacity-60")}>
                <RouteChip route={{ id: d.route_id, short_name: d.route_short_name, kind: d.kind, color: null, text_color: null }} />
                <div className="min-w-0 flex-1">
                  <p className="truncate text-sm font-medium">→ {destinationOf(d)}</p>
                  <p className="truncate text-xs text-muted-foreground">
                    {d.route_long_name}
                    {label.text ? <span className={cn("ml-2 rounded-full px-1.5 py-0.5 text-[11px] font-semibold", TONE[label.tone])}>{label.text}</span> : null}
                  </p>
                </div>
                <div className="text-right">
                  <p className="text-sm font-semibold tabular-nums">
                    {d.expected_time && d.expected_time !== d.time ? <><span className="mr-1 text-xs font-normal text-muted-foreground line-through">{d.time}</span>{d.expected_time}</> : d.time}
                  </p>
                  <p className={cn("text-xs tabular-nums", minutes !== null && minutes <= 2 ? "font-semibold text-pine" : "text-muted-foreground")}>{futureDay || minutes === null ? "" : minutes <= 0 ? "ahora" : minutes < 90 ? `${minutes} min` : ""}</p>
                </div>
              </li>
            );
          })}
        </ul>
      ) : (
        <p className="mt-3 rounded-2xl bg-muted p-4 text-sm text-muted-foreground">
          El horario abierto del operador no incluye salidas en esta parada en los próximos días.{operatorUrl ? <> Consulta la <a href={operatorUrl} target="_blank" rel="noopener noreferrer" className="underline">web del operador</a>.</> : null}
        </p>
      )}
    </div>
  );
}
