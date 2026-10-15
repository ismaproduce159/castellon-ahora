import Link from "next/link";
import { Sparkle as Sparkles } from "@phosphor-icons/react/dist/ssr";
import { EmptyState } from "@/components/common/empty-state";
import { CardGrid, PageHeader } from "@/components/common/section";
import { PromotionCard } from "@/components/cards/promotion-card";
import { listActivePromotions } from "@/lib/data/promotions";
import { breadcrumbJsonLd, JsonLdScript } from "@/lib/seo/jsonld";
import { buildMetadata } from "@/lib/seo/metadata";
import { cn } from "@/lib/utils";

export const metadata = buildMetadata({
  title: "Promociones exclusivas en Castellón: descuentos en restaurantes y comercios",
  description: "Ofertas y descuentos exclusivos para usuarios de la web en restaurantes, cafeterías, bares y comercios de Castelló de la Plana y el Grao. Enseña el código o el QR.",
  path: "/promociones",
});

export default async function PromotionsPage({ searchParams }: PageProps<"/promociones">) {
  const sp = await searchParams;
  const district = typeof sp.zona === "string" ? sp.zona : undefined;
  const category = typeof sp.category === "string" ? sp.category : undefined;
  const all = await listActivePromotions({ limit: 200 });
  const promos = all.filter((p) => !district || p.district === district).filter((p) => !category || p.category === category);
  const districts = [...new Set(all.map((p) => p.district).filter(Boolean))] as string[];
  const categories = [...new Set(all.map((p) => p.category).filter(Boolean))] as string[];
  return (
    <>
      <JsonLdScript data={breadcrumbJsonLd([{ name: "Inicio", href: "/" }, { name: "Promociones", href: "/promociones" }])} />
      <PageHeader eyebrow="Solo en Castellón Ahora" title="Promociones exclusivas en Castellón" subtitle="Ofertas creadas por negocios locales y aprobadas por la plataforma. Pulsa «Obtener promoción», enseña el código o el QR y disfruta.">
        <div className="flex flex-wrap gap-2">
          <Link href="/promociones" className={cn("rounded-full px-3 py-1 text-xs font-medium", !district && !category ? "bg-foreground text-background" : "bg-muted")}>Todas</Link>
          {districts.map((d) => <Link key={d} href={`/promociones?zona=${encodeURIComponent(d)}`} className={cn("rounded-full px-3 py-1 text-xs font-medium", district === d ? "bg-foreground text-background" : "bg-muted hover:bg-muted/70")}>{d}</Link>)}
          {categories.map((c) => <Link key={c} href={`/promociones?category=${encodeURIComponent(c)}`} className={cn("rounded-full px-3 py-1 text-xs font-medium capitalize", category === c ? "bg-foreground text-background" : "bg-muted hover:bg-muted/70")}>{c}</Link>)}
        </div>
      </PageHeader>
      <div className="container-app space-y-6">
        <div className="flex items-start gap-3 rounded-2xl bg-accent p-4 text-sm text-accent-foreground">
          <Sparkles className="mt-0.5 size-4 shrink-0" aria-hidden />
          <p>Las promociones con la etiqueta <strong>EXCLUSIVO WEB</strong> solo se pueden usar mostrando Castellón Ahora (web o app) en el local. Nunca las obtenemos por scraping: las crea el negocio o la administración.</p>
        </div>
        {promos.length ? <CardGrid>{promos.map((p) => <PromotionCard key={p.id} promotion={p} />)}</CardGrid> : <EmptyState title="No hay promociones activas ahora mismo" description="¿Tienes un negocio en Castellón? Publica tu promoción exclusiva."><Link href="/negocios" className="text-sm font-semibold text-sea underline">Para negocios</Link></EmptyState>}
      </div>
    </>
  );
}
