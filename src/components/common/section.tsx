import Image from "next/image";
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
    <section id={id} className={cn("py-7 sm:py-10", className)}>
      <div className="container-app mb-3 flex items-end justify-between gap-4">
        <div>
          <h2 className="text-2xl font-semibold sm:text-3xl">{title}</h2>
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

/** Cabecera con fotografía real (Wikimedia Commons u operador) y crédito; misma jerarquía que PageHeader. */
export function PhotoHeader({ title, subtitle, children, eyebrow, photo }: { title: string; subtitle?: string; children?: React.ReactNode; eyebrow?: string; photo: { url: string; alt: string; credit: string; credit_url: string } }) {
  return (
    <header className="relative isolate overflow-hidden text-white">
      <Image src={photo.url} alt={photo.alt} fill priority sizes="100vw" className="object-cover object-center" />
      <div className="absolute inset-0 bg-gradient-to-t from-sea-deep/95 via-sea-deep/60 to-sea-deep/20" aria-hidden />
      <div className="container-app relative pt-16 pb-6 sm:pt-28 sm:pb-8">
        {eyebrow ? <p className="mb-1 text-xs font-semibold tracking-widest text-white/75 uppercase">{eyebrow}</p> : null}
        <h1 className="text-3xl font-semibold text-balance sm:text-4xl">{title}</h1>
        {subtitle ? <p className="mt-2 max-w-2xl text-white/85">{subtitle}</p> : null}
        {children ? <div className="mt-4">{children}</div> : null}
      </div>
      <p className="absolute right-3 bottom-1.5 text-[10px] text-white/60">Foto: <a href={photo.credit_url} target="_blank" rel="noopener noreferrer" className="underline">{photo.credit}</a></p>
    </header>
  );
}

