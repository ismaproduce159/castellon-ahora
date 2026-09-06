import Link from "next/link";
import { BookOpenText, Buildings, CalendarBlank, ForkKnife, Key, MagnifyingGlass, MapPin, Newspaper, Umbrella } from "@phosphor-icons/react/dist/ssr";
import { SearchBar } from "@/components/common/search-bar";
import { PageHeader } from "@/components/common/section";
import { buildMetadata } from "@/lib/seo/metadata";

export const metadata = buildMetadata({ title: "Explorar Castellón", description: "Agenda, lugares, restaurantes, playas, alquileres, noticias y guías de Castelló de la Plana en un solo sitio.", path: "/explorar" });

const SECTIONS = [
  { href: "/eventos", icon: CalendarBlank, title: "Agenda", text: "Eventos oficiales de hoy, mañana y el fin de semana", tone: "bg-orange-100 text-orange-700" },
  { href: "/restaurantes", icon: ForkKnife, title: "Dónde comer", text: "Arroces, tapas, cafeterías y promociones exclusivas", tone: "bg-amber-100 text-amber-700" },
  { href: "/lugares", icon: MapPin, title: "Lugares", text: "Museos, monumentos, parques y servicios", tone: "bg-slate-200 text-slate-700" },
  { href: "/playas", icon: Umbrella, title: "Playas", text: "Pinar, Gurugú y Serradal con el estado del mar", tone: "bg-sky-100 text-sky-700" },
  { href: "/alquileres", icon: Key, title: "Alquileres", text: "Pisos y habitaciones publicados por propietarios y agencias", tone: "bg-yellow-100 text-yellow-800" },
  { href: "/guias", icon: BookOpenText, title: "Guías", text: "Magdalena, el Grao, con niños, cuando llueve, cómo moverse", tone: "bg-emerald-100 text-emerald-700" },
  { href: "/noticias", icon: Newspaper, title: "Noticias", text: "Actualidad oficial del Ayuntamiento", tone: "bg-stone-200 text-stone-700" },
  { href: "/negocios", icon: Buildings, title: "Para negocios", text: "Reclama tu ficha y publica promociones gratis", tone: "bg-violet-100 text-violet-700" },
];

export default function ExplorePage() {
  return (
    <>
      <PageHeader eyebrow="Explorar" title="Todo Castellón, a un toque" subtitle="Elige por dónde empezar o busca directamente.">
        <SearchBar size="md" placeholder="Buscar eventos, sitios, paradas…" />
      </PageHeader>
      <div className="container-app">
        <ul className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          {SECTIONS.map((s) => {
            const Icon = s.icon;
            return (
              <li key={s.href}>
                <Link href={s.href} className="flex h-full items-start gap-3 rounded-2xl bg-card p-4 ring-1 ring-foreground/[0.07] shadow-sm transition hover:bg-muted/40">
                  <span className={`inline-flex size-11 shrink-0 items-center justify-center rounded-xl ${s.tone}`}><Icon size={24} weight="duotone" aria-hidden /></span>
                  <span><span className="block font-semibold">{s.title}</span><span className="block text-sm text-muted-foreground">{s.text}</span></span>
                </Link>
              </li>
            );
          })}
        </ul>
        <p className="mt-6 inline-flex items-center gap-1.5 text-sm text-muted-foreground"><MagnifyingGlass size={16} aria-hidden /> También puedes buscar desde la barra superior en cualquier página.</p>
      </div>
    </>
  );
}
