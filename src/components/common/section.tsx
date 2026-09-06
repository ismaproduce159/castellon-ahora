import Link from "next/link";
import { ArrowRight } from "@phosphor-icons/react/dist/ssr";
import { cn } from "@/lib/utils";

interface SectionProps {
  title: string;
  subtitle?: string;
  href?: string;
  linkLabel?: string;
  children: React.ReactNode;
  className?: string;
  id?: string;
}

export function Section({ title, subtitle, href, linkLabel = "Ver todo", children, className, id }: SectionProps) {
  return (
    <section id={id} className={cn("py-6 sm:py-8", className)}>
      <div className="container-app mb-3 flex items-end justify-between gap-4">
        <div>
          <h2 className="text-xl font-semibold sm:text-2xl">{title}</h2>
          {subtitle ? <p className="mt-0.5 text-sm text-muted-foreground">{subtitle}</p> : null}
        </div>
        {href ? (
          <Link href={href} className="inline-flex shrink-0 items-center gap-1 text-sm font-medium text-sea hover:underline">
            {linkLabel} <ArrowRight className="size-4" aria-hidden />
          </Link>
        ) : null}
      </div>
      {children}
    </section>
  );
}

/** Carrusel horizontal en móvil, grid en escritorio. */
export function CardRow({ children, className }: { children: React.ReactNode; className?: string }) {
  return (
    <div className={cn("container-app", className)}>
      <div className="-mx-4 flex snap-x snap-mandatory gap-3 overflow-x-auto px-4 pb-2 scrollbar-none sm:mx-0 sm:grid sm:grid-cols-2 sm:overflow-visible sm:px-0 lg:grid-cols-3 xl:grid-cols-4 [&>*]:w-[78vw] [&>*]:shrink-0 [&>*]:snap-start sm:[&>*]:w-auto">{children}</div>
    </div>
  );
}

export function CardGrid({ children, className }: { children: React.ReactNode; className?: string }) {
  return <div className={cn("grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3", className)}>{children}</div>;
}

export function PageHeader({ title, subtitle, children, eyebrow }: { title: string; subtitle?: string; children?: React.ReactNode; eyebrow?: string }) {
  return (
    <header className="container-app pt-6 pb-4 sm:pt-10">
      {eyebrow ? <p className="mb-1 text-xs font-semibold tracking-widest text-sun-ink uppercase">{eyebrow}</p> : null}
      <h1 className="text-3xl font-semibold text-balance sm:text-4xl">{title}</h1>
      {subtitle ? <p className="mt-2 max-w-2xl text-muted-foreground">{subtitle}</p> : null}
      {children ? <div className="mt-4">{children}</div> : null}
    </header>
  );
}
