import Image from "next/image";
import Link from "next/link";
import { notFound } from "next/navigation";
import { BeachCard } from "@/components/cards/beach-card";
import { EventCard } from "@/components/cards/event-card";
import { PlaceCard } from "@/components/cards/place-card";
import { PromotionCard } from "@/components/cards/promotion-card";
import { RouteCard } from "@/components/cards/transport-card";
import { CardGrid, PageHeader } from "@/components/common/section";
import { GUIDES, getGuide, type GuideBlock } from "@/content/guides";
import { APP_NAME, APP_URL } from "@/lib/config";
import { getBeaches } from "@/lib/data/beaches";
import { getEvents } from "@/lib/data/events";
import { getPlaces } from "@/lib/data/places";
import { listActivePromotions } from "@/lib/data/promotions";
import { getRoutes } from "@/lib/data/transport";
import { breadcrumbJsonLd, faqJsonLd, JsonLdScript } from "@/lib/seo/jsonld";
import { buildMetadata } from "@/lib/seo/metadata";
import { formatDate, getTodayInCastellon } from "@/lib/time";

export async function generateMetadata({ params }: PageProps<"/guias/[slug]">) {
  const { slug } = await params;
  const g = getGuide(slug);
  if (!g) return {};
  return buildMetadata({ title: g.title, description: g.description, path: `/guias/${g.slug}`, type: "article", publishedTime: g.updated });
}

/** Bloques dinámicos: datos oficiales que la app ya sincroniza (agenda, directorio, playas, TRAM, promociones). */
async function Block({ block }: { block: GuideBlock }) {
  if (block.type === "events") {
    const { today } = getTodayInCastellon();
    const events = await getEvents({ from: today, category: block.category, limit: block.limit ?? 8 }).catch(() => []);
    if (!events.length) return <p className="text-sm text-muted-foreground">Ahora mismo no hay actos de este tipo en la agenda oficial. <Link href="/eventos" className="underline">Ver toda la agenda</Link>.</p>;
    return <CardGrid>{events.map((e) => <EventCard key={e.id} event={e} compact />)}</CardGrid>;
  }
  if (block.type === "places") {
    // Primero las fichas con foto: la guía luce mejor y sigue siendo el mismo directorio
    const places = (await getPlaces({ category: block.category, district: block.district, limit: (block.limit ?? 12) * 2 }).catch(() => [])).sort((a, b) => Number(Boolean(b.image_url)) - Number(Boolean(a.image_url))).slice(0, block.limit ?? 12);
    if (!places.length) return <p className="text-sm text-muted-foreground">Todavía no hay lugares de esta categoría en el directorio.</p>;
    return <CardGrid>{places.map((p) => <PlaceCard key={p.id} place={p} />)}</CardGrid>;
  }
  if (block.type === "beaches") {
    const beaches = await getBeaches().catch(() => []);
    return <CardGrid>{beaches.map((b) => <BeachCard key={b.id} beach={b} />)}</CardGrid>;
  }
  if (block.type === "tram") {
    const routes = await getRoutes("TRAM").catch(() => []);
    if (!routes.length) return <p className="text-sm text-muted-foreground">Horarios del TRAM temporalmente no disponibles. <Link href="/transporte/tram" className="underline">Ver TRAM</Link>.</p>;
    return <div className="grid gap-2 sm:grid-cols-2">{routes.map((r) => <RouteCard key={r.id} route={r} />)}</div>;
  }
  const promos = await listActivePromotions({ category: block.category, limit: 6 }).catch(() => []);
  if (!promos.length) return <p className="text-sm text-muted-foreground">No hay promociones activas ahora mismo. <Link href="/promociones" className="underline">Ver promociones</Link>.</p>;
  return <CardGrid>{promos.map((p) => <PromotionCard key={p.id} promotion={p} />)}</CardGrid>;
}

export default async function GuidePage({ params }: PageProps<"/guias/[slug]">) {
  const { slug } = await params;
  const g = getGuide(slug);
  if (!g) notFound();
  const others = GUIDES.filter((x) => x.slug !== g.slug);
  const article = {
    "@context": "https://schema.org",
    "@type": "Article",
    headline: g.title,
    description: g.description,
    datePublished: g.updated,
    dateModified: g.updated,
    inLanguage: "es",
    author: { "@type": "Organization", name: APP_NAME, url: APP_URL },
    publisher: { "@type": "Organization", name: APP_NAME, url: APP_URL },
    mainEntityOfPage: `${APP_URL}/guias/${g.slug}`,
    citation: g.sources.map((s) => s.url),
  };
  return (
    <>
      <JsonLdScript data={[breadcrumbJsonLd([{ name: "Inicio", href: "/" }, { name: "Guías", href: "/guias" }, { name: g.title, href: `/guias/${g.slug}` }]), article, ...(g.faq ? [faqJsonLd(g.faq)] : [])]} />
      <PageHeader eyebrow={g.eyebrow} title={g.title} subtitle={g.intro} />
      <article className="container-app space-y-8">
        {g.image ? (
          <figure>
            <div className="relative aspect-[16/7] overflow-hidden rounded-3xl bg-muted">
              <Image src={g.image.url} alt={g.image.alt} fill priority sizes="(max-width: 1152px) 100vw, 1152px" className="object-cover" />
            </div>
            <figcaption className="mt-1 text-right text-[11px] text-muted-foreground">
              {g.image.alt}. Foto: <a href={g.image.credit_url} target="_blank" rel="noopener noreferrer" className="underline">{g.image.credit}</a>
            </figcaption>
          </figure>
        ) : null}
        <p className="text-xs text-muted-foreground">Fuentes verificadas el {formatDate(g.updated, "es", { day: "numeric", month: "long", year: "numeric" })}. Los bloques con tarjetas se actualizan automáticamente con la agenda y el directorio oficiales.</p>
        {g.sections.map((s) => (
          <section key={s.heading} className="space-y-3">
            <h2 className="text-xl font-semibold sm:text-2xl">{s.heading}</h2>
            {s.paragraphs.map((p) => (
              <p key={p.slice(0, 40)} className="max-w-3xl text-foreground/90">{p}</p>
            ))}
            {s.bullets ? (
              <ul className="max-w-3xl list-disc space-y-1 pl-5 text-foreground/90">
                {s.bullets.map((b) => <li key={b.slice(0, 40)}>{b}</li>)}
              </ul>
            ) : null}
            {s.block ? (
              <div className="space-y-2">
                <h3 className="text-sm font-semibold text-muted-foreground">{s.block.title}</h3>
                <Block block={s.block} />
              </div>
            ) : null}
          </section>
        ))}
        {g.faq ? (
          <section className="space-y-2">
            <h2 className="text-xl font-semibold sm:text-2xl">Preguntas frecuentes</h2>
            <div className="divide-y divide-border rounded-2xl bg-card ring-1 ring-foreground/[0.07] shadow-sm">
              {g.faq.map((f) => (
                <details key={f.question} className="px-4 py-3">
                  <summary className="cursor-pointer list-none font-medium">{f.question}</summary>
                  <p className="mt-1.5 text-sm text-muted-foreground">{f.answer}</p>
                </details>
              ))}
            </div>
          </section>
        ) : null}
        <section className="rounded-2xl bg-muted/60 p-4 text-sm">
          <h2 className="font-semibold">Fuentes</h2>
          <ul className="mt-1 space-y-1">
            {g.sources.map((s) => (
              <li key={s.url}><a href={s.url} target="_blank" rel="noopener noreferrer" className="underline">{s.name}</a></li>
            ))}
          </ul>
        </section>
        <nav aria-label="Relacionado" className="flex flex-wrap gap-2 text-sm">
          {g.related.map(([href, label]) => <Link key={href} href={href} className="rounded-full bg-muted px-3 py-1.5 hover:bg-muted/70">{label}</Link>)}
        </nav>
        <section>
          <h2 className="text-lg font-semibold">Más guías</h2>
          <ul className="mt-2 grid gap-2 sm:grid-cols-2">
            {others.map((o) => (
              <li key={o.slug}>
                <Link href={`/guias/${o.slug}`} className="flex gap-3 rounded-2xl bg-card p-3 ring-1 ring-foreground/[0.07] shadow-sm hover:bg-muted/40">
                  {o.image ? <span className="relative size-16 shrink-0 overflow-hidden rounded-xl bg-muted"><Image src={o.image.url} alt="" fill sizes="64px" className="object-cover" /></span> : null}
                  <span><p className="text-xs font-semibold tracking-widest text-sun-ink uppercase">{o.eyebrow}</p><p className="font-medium">{o.title}</p></span>
                </Link>
              </li>
            ))}
          </ul>
        </section>
      </article>
    </>
  );
}
