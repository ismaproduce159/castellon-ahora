import Image from "next/image";
import Link from "next/link";
import { Suspense } from "react";
import { CalendarDays, Key, Sun, Tag, Umbrella, UtensilsCrossed } from "lucide-react";
import { SearchBar } from "@/components/common/search-bar";
import { BlockSkeleton, RowSkeleton } from "@/components/common/skeletons";
import { BeachesSection, FeaturedPlacesSection, FreePlansSection, GraoSection, LatestRentalsSection, MapCta, NewsSection, PromotionsSection, TodayEventsSection, TransportSection, WeatherSection, WeekendSection } from "@/components/home/sections";
import { getDictionary } from "@/i18n";
import { APP_NAME, CITY } from "@/lib/config";
import { getTodayInCastellon, formatDate } from "@/lib/time";
import { GUIDES } from "@/content/guides";
import { Section } from "@/components/common/section";

const QUICK = [
  { href: "/eventos?when=today", label: "Hoy", icon: Sun },
  { href: "/restaurantes", label: "Comer", icon: UtensilsCrossed },
  { href: "/eventos", label: "Eventos", icon: CalendarDays },
  { href: "/promociones", label: "Promos", icon: Tag },
  { href: "/alquileres", label: "Alquileres", icon: Key },
  { href: "/playas", label: "Playas", icon: Umbrella },
];

export default async function HomePage() {
  const dict = await getDictionary();
  const { today } = getTodayInCastellon();
  return (
    <>
      <section className="gradient-sea text-white">
        <div className="container-app pt-8 pb-10 sm:pt-14 sm:pb-16">
          <p className="text-xs font-semibold tracking-widest text-white/70 uppercase">
            {CITY.name} · {formatDate(today, "es", { weekday: "long", day: "numeric", month: "long" })}
          </p>
          <h1 className="mt-2 max-w-2xl text-3xl font-semibold text-balance sm:text-5xl">{dict.home.heroTitle}</h1>
          <p className="mt-3 max-w-xl text-white/85">{dict.home.heroSubtitle}</p>
          <div className="mt-6 max-w-2xl" data-hero-search>
            <SearchBar placeholder={dict.home.searchPlaceholder} />
          </div>
          <ul className="mt-5 -mx-4 flex gap-2 overflow-x-auto px-4 pb-1 scrollbar-none sm:mx-0 sm:flex-wrap sm:px-0">
            {QUICK.map((q) => {
              const Icon = q.icon;
              return (
                <li key={q.href} className="shrink-0">
                  <Link href={q.href} className="inline-flex items-center gap-1.5 rounded-full border border-white/25 bg-white/10 px-3.5 py-2 text-sm font-medium backdrop-blur transition hover:bg-white/20">
                    <Icon className="size-4" aria-hidden /> {q.label}
                  </Link>
                </li>
              );
            })}
          </ul>
        </div>
      </section>

      <Suspense fallback={<div className="container-app py-2"><BlockSkeleton className="h-28" /></div>}>
        <WeatherSection />
      </Suspense>
      <Suspense fallback={<RowSkeleton />}>
        <TodayEventsSection />
      </Suspense>
      <Suspense fallback={<div className="container-app"><BlockSkeleton className="h-40" /></div>}>
        <TransportSection />
      </Suspense>
      <Suspense fallback={<RowSkeleton />}>
        <PromotionsSection />
      </Suspense>
      <Suspense fallback={<RowSkeleton />}>
        <WeekendSection />
      </Suspense>
      <Suspense fallback={<RowSkeleton />}>
        <FeaturedPlacesSection />
      </Suspense>
      <Suspense fallback={<RowSkeleton />}>
        <LatestRentalsSection />
      </Suspense>
      <Suspense fallback={<RowSkeleton count={3} />}>
        <BeachesSection />
      </Suspense>
      <Suspense fallback={<RowSkeleton />}>
        <GraoSection />
      </Suspense>
      <Suspense fallback={<RowSkeleton />}>
        <FreePlansSection />
      </Suspense>
      <Section title="Guías de Castellón" subtitle="Con datos oficiales verificados" href="/guias" linkLabel="Todas las guías">
        <div className="container-app">
          <ul className="-mx-4 flex gap-3 overflow-x-auto px-4 pb-2 scrollbar-none sm:mx-0 sm:grid sm:grid-cols-2 sm:px-0 lg:grid-cols-5">
            {GUIDES.map((g) => (
              <li key={g.slug} className="w-[70vw] shrink-0 sm:w-auto">
                <Link href={`/guias/${g.slug}`} className="flex h-full flex-col overflow-hidden rounded-2xl bg-card ring-1 ring-foreground/10 transition hover:bg-muted/40">
                  {g.image ? <span className="relative block aspect-[16/9] bg-muted"><Image src={g.image.url} alt="" fill sizes="(max-width: 640px) 70vw, 20vw" className="object-cover" /></span> : null}
                  <span className="flex flex-1 flex-col p-3">
                    <span className="text-xs font-semibold tracking-widest text-sun-ink uppercase">{g.eyebrow}</span>
                    <span className="mt-1 font-semibold leading-snug">{g.title}</span>
                  </span>
                </Link>
              </li>
            ))}
          </ul>
        </div>
      </Section>
      <Suspense fallback={<RowSkeleton />}>
        <NewsSection />
      </Suspense>
      <MapCta />
      <p className="sr-only">{APP_NAME}</p>
    </>
  );
}
