import Link from "next/link";
import { FreshnessIndicator } from "@/components/common/badges";
import { EmptyState, Unavailable } from "@/components/common/empty-state";
import { CardGrid, PageHeader } from "@/components/common/section";
import { EventCard, eventCategoryLabel } from "@/components/cards/event-card";
import { getEvents, getEventsLastSync } from "@/lib/data/events";
import { EVENT_CATEGORIES, EventCategory } from "@/lib/schemas";
import { buildMetadata } from "@/lib/seo/metadata";
import { breadcrumbJsonLd, JsonLdScript } from "@/lib/seo/jsonld";
import { getTodayInCastellon } from "@/lib/time";
import { cn } from "@/lib/utils";

export const metadata = buildMetadata({
  title: "Eventos en Castellón: agenda de hoy, mañana y fin de semana",
  description: "Agenda oficial de eventos en Castelló de la Plana y el Grau: conciertos, exposiciones, fiestas, deporte, planes gratis y actividades para hoy y este fin de semana.",
  path: "/eventos",
});

const WHEN = [
  { key: "all", label: "Próximos" },
  { key: "today", label: "Hoy" },
  { key: "tomorrow", label: "Mañana" },
  { key: "weekend", label: "Fin de semana" },
  { key: "week", label: "Esta semana" },
] as const;

export default async function EventsPage({ searchParams }: PageProps<"/eventos">) {
  const sp = await searchParams;
  const when = typeof sp.when === "string" ? sp.when : "all";
  const category = EventCategory.safeParse(sp.category).data;
  const free = sp.free === "1";
  const t = getTodayInCastellon();
  const range = when === "today" ? { from: t.today, to: t.today } : when === "tomorrow" ? { from: t.tomorrow, to: t.tomorrow } : when === "weekend" ? t.weekend : when === "week" ? { from: t.today, to: t.week.end } : {};

  let events = null as Awaited<ReturnType<typeof getEvents>> | null;
  let last: string | null = null;
  try {
    [events, last] = await Promise.all([getEvents({ ...range, category, free: free || undefined, limit: 120 }), getEventsLastSync()]);
  } catch {
    events = null;
  }
  const link = (params: Record<string, string | undefined>) => {
    const q = new URLSearchParams();
    const merged = { when, category, free: free ? "1" : undefined, ...params };
    for (const [k, v] of Object.entries(merged)) if (v && v !== "all") q.set(k, v);
    const s = q.toString();
    return `/eventos${s ? `?${s}` : ""}`;
  };

  return (
    <>
      <JsonLdScript data={breadcrumbJsonLd([{ name: "Inicio", href: "/" }, { name: "Eventos", href: "/eventos" }])} />
      <PageHeader eyebrow="Agenda oficial" title="Eventos en Castellón" subtitle="Qué hacer hoy, mañana y este fin de semana según la agenda de Castelló Turismo y el Ayuntamiento.">
        <div className="flex flex-wrap gap-2">
          {WHEN.map((w) => (
            <Link key={w.key} href={link({ when: w.key })} className={cn("rounded-full border px-3 py-1.5 text-sm font-medium transition", when === w.key ? "border-sea bg-sea text-white" : "border-border bg-card hover:bg-muted")}>
              {w.label}
            </Link>
          ))}
          <Link href={link({ free: free ? undefined : "1" })} className={cn("rounded-full border px-3 py-1.5 text-sm font-medium transition", free ? "border-pine bg-pine text-white" : "border-border bg-card hover:bg-muted")}>
            Gratis
          </Link>
        </div>
        <div className="mt-2 -mx-4 flex gap-2 overflow-x-auto px-4 pb-1 scrollbar-none sm:mx-0 sm:flex-wrap sm:px-0">
          <Link href={link({ category: undefined })} className={cn("shrink-0 rounded-full px-3 py-1 text-xs font-medium", !category ? "bg-foreground text-background" : "bg-muted hover:bg-muted/70")}>
            Todas
          </Link>
          {EVENT_CATEGORIES.map((c) => (
            <Link key={c} href={link({ category: c })} className={cn("shrink-0 rounded-full px-3 py-1 text-xs font-medium", category === c ? "bg-foreground text-background" : "bg-muted hover:bg-muted/70")}>
              {eventCategoryLabel(c)}
            </Link>
          ))}
        </div>
      </PageHeader>
      <div className="container-app">
        {events === null ? (
          <Unavailable what="Agenda de eventos" source="Castelló Turismo" />
        ) : events.length === 0 ? (
          <EmptyState title="No hay eventos para este filtro" description="Prueba con otro día o categoría." />
        ) : (
          <>
            <h2 className="sr-only">Listado de eventos</h2>
            <CardGrid>
              {events.map((e, i) => (
                <EventCard key={e.id} event={e} priority={i < 2} />
              ))}
            </CardGrid>
          </>
        )}
        <FreshnessIndicator className="mt-4" date={last} sourceName="Castelló Turismo (Ayuntamiento de Castelló)" sourceUrl="https://castellonturismo.org/agenda/" />
      </div>
    </>
  );
}
