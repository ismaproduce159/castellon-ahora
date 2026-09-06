import Link from "next/link";
import { FreshnessIndicator } from "@/components/common/badges";
import { EmptyState, Unavailable } from "@/components/common/empty-state";
import { CardGrid, PageHeader } from "@/components/common/section";
import { NewsCard } from "@/components/cards/news-card";
import { getNews, getNewsLastSync } from "@/lib/data/news";
import { NEWS_PRIORITY_TOPICS } from "@/lib/schemas";
import { breadcrumbJsonLd, JsonLdScript } from "@/lib/seo/jsonld";
import { buildMetadata } from "@/lib/seo/metadata";
import { cn } from "@/lib/utils";

export const metadata = buildMetadata({
  title: "Noticias de Castellón: actualidad oficial del Ayuntamiento",
  description: "Últimas noticias oficiales del Ayuntamiento de Castelló: fiestas, cultura, movilidad, playas, Grao, deportes, servicios públicos y avisos.",
  path: "/noticias",
});

const TOPIC_LABEL: Record<string, string> = { turismo: "Turismo", fiestas: "Fiestas", cultura: "Cultura", movilidad: "Movilidad", emergencias: "Emergencias", playas: "Playas", grao: "Grao", deportes: "Deportes", eventos: "Eventos", trafico: "Tráfico", servicios: "Servicios" };

export default async function NewsPage({ searchParams }: PageProps<"/noticias">) {
  const sp = await searchParams;
  const topic = typeof sp.topic === "string" && (NEWS_PRIORITY_TOPICS as readonly string[]).includes(sp.topic) ? sp.topic : undefined;
  let news: Awaited<ReturnType<typeof getNews>> | null = null;
  let last: string | null = null;
  try {
    [news, last] = await Promise.all([getNews({ limit: 60, topic, prioritized: !topic }), getNewsLastSync()]);
  } catch {
    news = null;
  }
  return (
    <>
      <JsonLdScript data={breadcrumbJsonLd([{ name: "Inicio", href: "/" }, { name: "Noticias", href: "/noticias" }])} />
      <PageHeader eyebrow="Actualidad" title="Noticias de Castellón" subtitle="Resúmenes de las noticias oficiales del Ayuntamiento. El artículo completo siempre en la fuente.">
        <div className="-mx-4 flex gap-2 overflow-x-auto px-4 scrollbar-none sm:mx-0 sm:flex-wrap sm:px-0">
          <Link href="/noticias" className={cn("shrink-0 rounded-full px-3 py-1 text-xs font-medium", !topic ? "bg-foreground text-background" : "bg-muted")}>Destacadas</Link>
          {NEWS_PRIORITY_TOPICS.map((t) => (
            <Link key={t} href={`/noticias?topic=${t}`} className={cn("shrink-0 rounded-full px-3 py-1 text-xs font-medium", topic === t ? "bg-foreground text-background" : "bg-muted hover:bg-muted/70")}>{TOPIC_LABEL[t]}</Link>
          ))}
        </div>
      </PageHeader>
      <div className="container-app">
        {news === null ? <Unavailable what="Noticias" source="castello.es" /> : news.length === 0 ? <EmptyState title="Sin noticias para este tema" /> : <CardGrid>{news.map((n) => <NewsCard key={n.id} news={n} />)}</CardGrid>}
        <FreshnessIndicator className="mt-4" date={last} sourceName="Ayuntamiento de Castelló" sourceUrl="https://www.castello.es/es/noticies" />
      </div>
    </>
  );
}
