import Link from "next/link";
import Image from "next/image";
import { BookOpenText, Buildings, Bus, CalendarBlank, ForkKnife, Key, MagnifyingGlass, MapPin, Newspaper, Umbrella } from "@phosphor-icons/react/dist/ssr";
import { GUIDES } from "@/content/guides";
import { TRANSPORT_PHOTOS } from "@/content/transport-media";
import { BEACHES } from "@/lib/data/seed-demo";
import { SearchBar } from "@/components/common/search-bar";
import { PageHeader } from "@/components/common/section";
import { buildMetadata } from "@/lib/seo/metadata";

export const metadata = buildMetadata({ title: "Explorar Castellón", description: "Agenda, lugares, restaurantes, playas, alquileres, noticias y guías de Castelló de la Plana en un solo sitio.", path: "/explorar" });

const photoOf = (slug: string) => GUIDES.find((g) => g.slug === slug)?.image?.url ?? null;
const SECTIONS: Array<{ href: string; icon: typeof CalendarBlank; title: string; text: string; tone: string; photo?: string | null }> = [
  { href: "/transporte", icon: Bus, title: "Transporte", text: "Próximas salidas de bus y TRAM, trenes en directo", tone: "bg-sky-100 text-sky-800", photo: TRANSPORT_PHOTOS.bus.url },
  { href: "/eventos", icon: CalendarBlank, title: "Agenda", text: "Eventos oficiales de hoy, mañana y el fin de semana", tone: "bg-orange-100 text-orange-700", photo: photoOf("fiestas-de-la-magdalena") },
  { href: "/restaurantes", icon: ForkKnife, title: "Dónde comer", text: "Arroces, tapas, cafeterías y promociones exclusivas", tone: "bg-amber-100 text-amber-700" },
  { href: "/lugares", icon: MapPin, title: "Lugares", text: "Museos, monumentos, parques y servicios", tone: "bg-slate-200 text-slate-700", photo: photoOf("que-hacer-en-castellon-cuando-llueve") },
  { href: "/playas", icon: Umbrella, title: "Playas", text: "Pinar, Gurugú y Serradal con el estado del mar", tone: "bg-sky-100 text-sky-700", photo: BEACHES.find((b) => b.slug === "playa-del-pinar")?.image_url ?? null },
  { href: "/alquileres", icon: Key, title: "Alquileres", text: "Pisos y habitaciones publicados por propietarios y agencias", tone: "bg-yellow-100 text-yellow-800" },
  { href: "/guias", icon: BookOpenText, title: "Guías", text: "Magdalena, el Grao, con niños, cuando llueve, cómo moverse", tone: "bg-emerald-100 text-emerald-700", photo: photoOf("el-grao-de-castellon") },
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
                <Link href={s.href} className="group flex h-full flex-col overflow-hidden rounded-2xl bg-card ring-1 ring-foreground/[0.07] shadow-sm transition hover:-translate-y-0.5 hover:shadow-lg">
                  {s.photo ? (
                    <span className="relative block aspect-[16/9] bg-muted"><Image src={s.photo} alt="" fill sizes="(max-width: 640px) 100vw, 25vw" className="object-cover transition duration-500 group-hover:scale-[1.03]" /></span>
                  ) : (
                    <span className={`flex aspect-[16/9] items-center justify-center ${s.tone}`}><Icon size={40} weight="duotone" aria-hidden /></span>
                  )}
                  <span className="flex flex-1 items-start gap-3 p-4">
                    <span className={`inline-flex size-9 shrink-0 items-center justify-center rounded-lg ${s.tone}`}><Icon size={20} weight="duotone" aria-hidden /></span>
                    <span><span className="block font-semibold">{s.title}</span><span className="block text-sm text-muted-foreground">{s.text}</span></span>
                  </span>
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
