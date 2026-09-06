import { PageHeader } from "@/components/common/section";

export function LegalPage({ title, subtitle, children, updated = "6 de septiembre de 2026" }: { title: string; subtitle?: string; children: React.ReactNode; updated?: string }) {
  return (
    <>
      <PageHeader title={title} subtitle={subtitle} />
      <div className="container-app max-w-3xl">
        <div className="prose prose-neutral max-w-none text-[15px] leading-relaxed [&_h2]:mt-8 [&_h2]:text-xl [&_h2]:font-semibold [&_h3]:mt-5 [&_h3]:font-semibold [&_p]:mt-3 [&_ul]:mt-3 [&_ul]:list-disc [&_ul]:pl-5 [&_li]:mt-1">{children}</div>
        <p className="mt-8 text-xs text-muted-foreground">Última actualización: {updated}</p>
      </div>
    </>
  );
}
