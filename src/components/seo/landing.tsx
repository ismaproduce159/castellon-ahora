import Link from "next/link";
import { CardGrid, PageHeader } from "@/components/common/section";
import { breadcrumbJsonLd, JsonLdScript } from "@/lib/seo/jsonld";

/** Landing SEO controlada: solo se renderiza con contenido suficiente; si no, se marca noindex desde metadata. */
export function SeoLanding({ title, intro, path, children, links = [], eyebrow }: { title: string; intro: string; path: string; children: React.ReactNode; links?: Array<[string, string]>; eyebrow?: string }) {
  return (
    <>
      <JsonLdScript data={breadcrumbJsonLd([{ name: "Inicio", href: "/" }, { name: title, href: path }])} />
      <PageHeader eyebrow={eyebrow} title={title} subtitle={intro} />
      <div className="container-app space-y-6">
        {children}
        {links.length ? <nav aria-label="Relacionado" className="flex flex-wrap gap-2 text-sm">{links.map(([href, label]) => <Link key={href} href={href} className="rounded-full bg-muted px-3 py-1.5 hover:bg-muted/70">{label}</Link>)}</nav> : null}
      </div>
    </>
  );
}

export { CardGrid };
