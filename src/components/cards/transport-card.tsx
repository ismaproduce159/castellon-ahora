import Link from "next/link";
import { Bus, MapPin, Train, Tram, Warning } from "@phosphor-icons/react/dist/ssr";
import { TRANSPORT_KIND_LABELS, type TransportAlert, type TransportKind, type TransportRoute, type TransportStop } from "@/lib/schemas";
import { formatDistance } from "@/lib/geo";
import { formatDateTime } from "@/lib/time";
import { cn } from "@/lib/utils";

export function kindIcon(kind: TransportKind, className = "size-4") {
  const props = { className, "aria-hidden": true as const, weight: "duotone" as const };
  if (kind === "TRAM") return <Tram {...props} />;
  if (kind === "CERCANIAS") return <Train {...props} />;
  return <Bus {...props} />;
}

const KIND_COLOR: Record<TransportKind, string> = { URBANO: "bg-sea text-white", TRAM: "bg-[oklch(0.5_0.17_28)] text-white", INTERURBANO: "bg-pine text-white", CERCANIAS: "bg-sea-deep text-white" };

export function RouteChip({ route, className }: { route: Pick<TransportRoute, "id" | "short_name" | "kind" | "color" | "text_color">; className?: string }) {
  return (
    <span className={cn("inline-flex h-6 min-w-8 items-center justify-center rounded-md px-1.5 text-xs font-bold", KIND_COLOR[route.kind], className)} style={route.color ? { backgroundColor: route.color, color: route.text_color ?? "#fff" } : undefined}>
      {route.short_name}
    </span>
  );
}

export function RouteCard({ route, className }: { route: TransportRoute; className?: string }) {
  return (
    <Link href={`/transporte/lineas/${encodeURIComponent(route.id)}`} className={cn("flex min-w-0 items-center gap-3 overflow-hidden rounded-2xl bg-card p-3 ring-1 ring-foreground/[0.07] shadow-sm card-hover", className)}>
      <RouteChip route={route} className="h-8 min-w-10 text-sm" />
      <div className="min-w-0 flex-1">
        <p className="truncate font-medium">{route.long_name}</p>
        <p className="inline-flex items-center gap-1 text-xs text-muted-foreground">
          {kindIcon(route.kind, "size-3.5")} {TRANSPORT_KIND_LABELS[route.kind]}
          {route.agency_name ? ` · ${route.agency_name}` : ""}
        </p>
      </div>
    </Link>
  );
}

export function StopCard({ stop, distance, className }: { stop: TransportStop; distance?: number; className?: string }) {
  return (
    <Link href={`/transporte/paradas/${encodeURIComponent(stop.id)}`} className={cn("flex min-w-0 items-center gap-3 overflow-hidden rounded-2xl bg-card p-3 ring-1 ring-foreground/[0.07] shadow-sm card-hover", className)}>
      <div className={cn("flex size-9 shrink-0 items-center justify-center rounded-full", KIND_COLOR[stop.kind])}>{kindIcon(stop.kind)}</div>
      <div className="min-w-0 flex-1">
        <p className="truncate font-medium">{stop.name}</p>
        <p className="truncate text-xs text-muted-foreground">
          {stop.route_short_names.slice(0, 6).join(" · ")}
          {stop.municipality ? ` · ${stop.municipality}` : ""}
        </p>
      </div>
      {distance !== undefined ? (
        <span className="inline-flex shrink-0 items-center gap-1 text-xs font-medium text-muted-foreground">
          <MapPin className="size-3.5" weight="duotone" aria-hidden /> {formatDistance(distance)}
        </span>
      ) : null}
    </Link>
  );
}

export function AlertCard({ alert, className }: { alert: TransportAlert; className?: string }) {
  return (
    <article className={cn("rounded-2xl border border-sun/40 bg-sun/10 p-3", className)}>
      <div className="flex items-start gap-2">
        <Warning className="mt-0.5 size-4 shrink-0 text-sun-ink" weight="duotone" aria-hidden />
        <div className="min-w-0 flex-1">
          <p className="font-medium">{alert.title}</p>
          {alert.body ? <p className="mt-1 line-clamp-3 text-sm text-muted-foreground">{alert.body}</p> : null}
          <p className="mt-1 text-xs text-muted-foreground">
            {TRANSPORT_KIND_LABELS[alert.kind]}
            {alert.route_short_names.length ? ` · ${alert.route_short_names.join(", ")}` : ""}
            {alert.published_at ? ` · ${formatDateTime(alert.published_at)}` : ""} · Fuente: {alert.source_url ? <a href={alert.source_url} target="_blank" rel="noopener noreferrer" className="underline">{alert.source_name}</a> : alert.source_name}
          </p>
        </div>
      </div>
    </article>
  );
}
