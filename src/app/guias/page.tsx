import Image from "next/image";
import Link from "next/link";
import { PageHeader } from "@/components/common/section";
import { GUIDES } from "@/content/guides";
import { breadcrumbJsonLd, JsonLdScript } from "@/lib/seo/jsonld";
import { buildMetadata } from "@/lib/seo/metadata";
import { formatDate } from "@/lib/time";

export const metadata = buildMetadata({ title: "Guías de Castellón: fiestas, playas, el Grao, transporte y planes", description: "Guías prácticas de Castelló de la Plana con datos oficiales verificados: Fiestas de la Magdalena, el Grao, qué hacer cuando llueve, cómo llegar y moverse, y planes con niños.", path: "/guias" });

export default function GuidesIndexPage() {
  return (
    <>
      <JsonLdScript data={breadcrumbJsonLd([{ name: "Inicio", href: "/" }, { name: "Guías", href: "/guias" }])} />
      <PageHeader eyebrow="Guías" title="Guías de Castellón" subtitle="Textos breves con datos verificados en fuentes oficiales y bloques que se actualizan solos con la agenda, el directorio y los horarios de transporte." />
      <div className="container-app">
        <ul className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {GUIDES.map((g) => (
            <li key={g.slug}>
              <Link href={`/guias/${g.slug}`} className="flex h-full flex-col overflow-hidden rounded-2xl bg-card ring-1 ring-foreground/[0.07] shadow-sm transition hover:bg-muted/40 [&>div:last-child]:p-4">
                {g.image ? <div className="relative aspect-[16/9] bg-muted"><Image src={g.image.url} alt={g.image.alt} fill sizes="(max-width: 640px) 100vw, 33vw" className="object-cover" /></div> : null}
                <div className="flex flex-1 flex-col">
                <p className="text-xs font-semibold tracking-widest text-sun-ink uppercase">{g.eyebrow}</p>
                <h2 className="mt-1 font-semibold leading-snug">{g.title}</h2>
                <p className="mt-1 line-clamp-3 text-sm text-muted-foreground">{g.description}</p>
                <p className="mt-auto pt-3 text-xs text-muted-foreground">Fuentes verificadas el {formatDate(g.updated)}</p>
                </div>
              </Link>
            </li>
          ))}
        </ul>
      </div>
    </>
  );
}
