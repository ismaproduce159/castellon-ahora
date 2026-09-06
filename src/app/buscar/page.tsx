import Link from "next/link";
import { CalendarBlank as CalendarDays, House as Home, Key, MapPin, Newspaper, Tag, Umbrella, Bus } from "@phosphor-icons/react/dist/ssr";
import { EmptyState } from "@/components/common/empty-state";
import { SearchBar } from "@/components/common/search-bar";
import { PageHeader } from "@/components/common/section";
import { track } from "@/lib/data/analytics";
import { searchAll, type SearchEntityType } from "@/lib/data/search";
import { buildMetadata } from "@/lib/seo/metadata";

export const metadata = buildMetadata({ title: "Buscar en Castellón", description: "Busca eventos, lugares, restaurantes, playas, alquileres, promociones, transporte y noticias de Castellón.", path: "/buscar", noIndex: true });

const META: Record<SearchEntityType, { label: string; icon: typeof Home }> = {
  event: { label: "Evento", icon: CalendarDays },
  place: { label: "Lugar", icon: MapPin },
  rental: { label: "Alquiler", icon: Key },
  promotion: { label: "Promoción", icon: Tag },
  news: { label: "Noticia", icon: Newspaper },
  beach: { label: "Playa", icon: Umbrella },
  stop: { label: "Parada", icon: Bus },
};

export default async function SearchPage({ searchParams }: PageProps<"/buscar">) {
  const sp = await searchParams;
  const q = typeof sp.q === "string" ? sp.q.trim().slice(0, 100) : "";
  const results = q.length >= 2 ? await searchAll(q, 40) : [];
  if (q) void track("search", { metadata: { q, results: results.length } });
  const grouped = new Map<SearchEntityType, typeof results>();
  for (const r of results) grouped.set(r.type, [...(grouped.get(r.type) ?? []), r]);
  return (
    <>
      <PageHeader title={q ? `Resultados para «${q}»` : "Buscar"} subtitle="Eventos, lugares, restaurantes, playas, alquileres, promociones, paradas y noticias. Tolerante a errores y sinónimos (Grao/Grau, piso/apartamento, bus/autobús).">
        <SearchBar defaultValue={q} autoFocus={!q} />
      </PageHeader>
      <div className="container-app space-y-6">
        {q.length < 2 ? (
          <div className="flex flex-wrap gap-2 text-sm">
            {["qué hacer hoy", "arroz", "Grao", "playa", "piso 2 habitaciones", "TRAM", "gratis", "promociones"].map((s) => (
              <Link key={s} href={`/buscar?q=${encodeURIComponent(s)}`} className="rounded-full bg-muted px-3 py-1.5 hover:bg-muted/70">{s}</Link>
            ))}
          </div>
        ) : results.length === 0 ? (
          <EmptyState title="Sin resultados" description="Prueba con otras palabras o revisa la ortografía." />
        ) : (
          [...grouped.entries()].map(([type, items]) => {
            const Icon = META[type].icon;
            return (
              <section key={type}>
                <h2 className="mb-2 inline-flex items-center gap-2 text-lg font-semibold"><Icon className="size-4 text-sea" aria-hidden /> {META[type].label}{items.length > 1 ? "s" : ""} <span className="text-sm font-normal text-muted-foreground">({items.length})</span></h2>
                <ul className="divide-y divide-border overflow-hidden rounded-2xl bg-card ring-1 ring-foreground/[0.07] shadow-sm">
                  {items.map((r) => (
                    <li key={`${r.type}-${r.id}`}>
                      <Link href={r.href} className="flex items-center gap-3 px-4 py-3 hover:bg-muted/60" {...(r.href.startsWith("http") ? { target: "_blank", rel: "noopener noreferrer" } : {})}>
                        <div className="min-w-0 flex-1">
                          <p className="truncate font-medium">{r.title}</p>
                          {r.subtitle ? <p className="truncate text-xs text-muted-foreground">{r.subtitle}</p> : null}
                        </div>
                        <span className="text-xs text-muted-foreground">→</span>
                      </Link>
                    </li>
                  ))}
                </ul>
              </section>
            );
          })
        )}
      </div>
    </>
  );
}
