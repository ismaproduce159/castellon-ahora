"use client";
import Link from "next/link";
import { ArrowRight, Bus } from "@phosphor-icons/react";
import { Suspense, useCallback, useEffect, useState } from "react";
import { NearMeButton, NearMePlaceholder } from "@/components/common/near-me-button";
import { LiveDepartures } from "@/components/transport/live-departures";
import { formatDistance, type LatLng } from "@/lib/geo";
import type { Departure, TransportStop } from "@/lib/schemas";

/** Marca local de «ya pedí ubicación en la portada»: no guarda coordenadas, solo el consentimiento. */
const OPT_IN_KEY = "castellon:live-nearby";
const RADIUS_M = 800;

type NearStop = TransportStop & { distance_m: number };
interface DeparturesPayload { items: Departure[]; realtime: boolean; attribution: string | null; future_day?: boolean; future_reason?: "later_today" | "ended" | "no_service" | null; service_date?: string }
type State =
  | { status: "idle" }
  | { status: "loading" }
  | { status: "ready"; center: LatLng; stop: NearStop; departures: DeparturesPayload }
  | { status: "none"; center: LatLng }
  | { status: "error" };

function readOptIn(): boolean {
  try {
    return localStorage.getItem(OPT_IN_KEY) === "1";
  } catch {
    return false;
  }
}
function writeOptIn(value: boolean) {
  try {
    if (value) localStorage.setItem(OPT_IN_KEY, "1");
    else localStorage.removeItem(OPT_IN_KEY);
  } catch {
    /* almacenamiento no disponible */
  }
}

/**
 * «En directo» en la portada: próximas 3 salidas de la parada más cercana (misma lógica que /cerca:
 * /api/transport/stops?lat&lng y /api/transport/stops/{id}/departures). No bloquea el render del servidor:
 * el HTML inicial solo lleva el botón; la ubicación se pide al pulsar o, si el navegador ya la concedió, al cargar.
 */
export function LiveNearby() {
  const [state, setState] = useState<State>({ status: "idle" });

  const load = useCallback(async (center: LatLng) => {
    setState({ status: "loading" });
    try {
      const res = await fetch(`/api/transport/stops?lat=${center.latitude.toFixed(5)}&lng=${center.longitude.toFixed(5)}&radius=${RADIUS_M}&limit=1`, { cache: "no-store" });
      if (!res.ok) throw new Error(String(res.status));
      const { items } = (await res.json()) as { items: NearStop[] };
      const stop = items[0];
      if (!stop) return setState({ status: "none", center });
      const dep = await fetch(`/api/transport/stops/${encodeURIComponent(stop.id)}/departures`, { cache: "no-store" });
      if (!dep.ok) throw new Error(String(dep.status));
      setState({ status: "ready", center, stop, departures: (await dep.json()) as DeparturesPayload });
    } catch {
      setState({ status: "error" });
    }
  }, []);

  const locate = useCallback(() => {
    if (!navigator.geolocation) return;
    setState({ status: "loading" });
    navigator.geolocation.getCurrentPosition(
      (pos) => void load({ latitude: pos.coords.latitude, longitude: pos.coords.longitude }),
      () => {
        writeOptIn(false);
        setState({ status: "idle" });
      },
      { enableHighAccuracy: false, timeout: 8000, maximumAge: 60000 },
    );
  }, [load]);

  // Al cargar: solo si el navegador ya tiene el permiso concedido (o el usuario lo pidió aquí antes), sin diálogos nuevos.
  useEffect(() => {
    let alive = true;
    const auto = async () => {
      const optIn = readOptIn();
      let granted: boolean | null = null;
      try {
        const p = await navigator.permissions?.query({ name: "geolocation" });
        if (p) granted = p.state === "granted" ? true : p.state === "denied" ? false : null;
      } catch {
        granted = null;
      }
      if (!alive) return;
      if (granted === false) return writeOptIn(false);
      if (granted === true || (granted === null && optIn)) locate();
    };
    void auto();
    return () => {
      alive = false;
    };
  }, [locate]);

  const onLocate = useCallback(
    (pos: { latitude: number; longitude: number }) => {
      writeOptIn(true);
      void load(pos);
    },
    [load],
  );

  const nearHref = state.status === "ready" || state.status === "none" ? `/transporte?lat=${state.center.latitude.toFixed(5)}&lng=${state.center.longitude.toFixed(5)}` : "/transporte";

  return (
    <section aria-labelledby="en-directo" aria-busy={state.status === "loading" || undefined} className="mt-3 rounded-3xl bg-card p-4 ring-1 ring-foreground/[0.07] shadow-sm sm:p-5">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h2 id="en-directo" className="inline-flex items-center gap-2 text-lg font-semibold">
          <span className="relative flex size-2.5" aria-hidden>
            <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-pine/60" />
            <span className="relative inline-flex size-2.5 rounded-full bg-pine" />
          </span>
          En directo
        </h2>
        <Link href={nearHref} className="inline-flex items-center gap-1 text-sm font-medium text-sea hover:underline">
          {state.status === "ready" || state.status === "none" ? "Todas las paradas cerca" : "Transporte"} <ArrowRight className="size-4" aria-hidden />
        </Link>
      </div>

      {state.status === "ready" ? (
        <div className="mt-3">
          <div className="mb-2 flex flex-wrap items-center justify-between gap-x-3 gap-y-1">
            <Link href={`/transporte/paradas/${encodeURIComponent(state.stop.id)}`} className="inline-flex min-w-0 items-center gap-1.5 font-semibold hover:underline">
              <Bus size={18} weight="duotone" className="shrink-0 text-sea" aria-hidden /> <span className="truncate">{state.stop.name}</span>
            </Link>
            <span className="text-xs text-muted-foreground">parada más cercana · a {formatDistance(state.stop.distance_m)}</span>
          </div>
          <LiveDepartures stopId={state.stop.id} initial={state.departures.items} initialRealtime={state.departures.realtime} attribution={state.departures.attribution} initialFutureDay={state.departures.future_day} initialFutureReason={state.departures.future_reason} initialServiceDate={state.departures.service_date} limit={3} />
        </div>
      ) : state.status === "loading" ? (
        <div className="mt-3 space-y-2" role="status">
          <p className="text-sm text-muted-foreground">Buscando la parada más cercana…</p>
          <div className="h-10 animate-pulse rounded-xl bg-muted" />
          <div className="h-10 animate-pulse rounded-xl bg-muted" />
        </div>
      ) : state.status === "none" ? (
        <p className="mt-3 text-sm text-muted-foreground">No hay paradas a menos de {RADIUS_M} m en nuestros horarios. Prueba a buscar tu dirección en Transporte.</p>
      ) : (
        <div className="mt-3">
          <p className="text-sm text-muted-foreground">{state.status === "error" ? "No hemos podido cargar las salidas. Inténtalo de nuevo en unos segundos." : "Próximas salidas de bus y TRAM de la parada más cercana a ti. Tu ubicación no se guarda en ningún servidor."}</p>
          <div className="mt-3">
            <Suspense fallback={<NearMePlaceholder label="Paradas cerca de mí" />}>
              <NearMeButton basePath="/transporte" label="Paradas cerca de mí" onLocate={onLocate} />
            </Suspense>
          </div>
        </div>
      )}
    </section>
  );
}
