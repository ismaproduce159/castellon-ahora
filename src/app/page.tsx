import Image from "next/image";
import Link from "next/link";
import { Suspense } from "react";
import { Bus, CalendarBlank, ForkKnife, Key, Sun, Tag, Umbrella } from "@phosphor-icons/react/dist/ssr";
import { SearchBar } from "@/components/common/search-bar";
import { BlockSkeleton, RowSkeleton } from "@/components/common/skeletons";
import { BeachesSection, FeaturedPlacesSection, LatestRentalsSection, MapCta, NewsSection, PromotionsSection, TodayEventsSection, TransportSection, WeatherSection, WeekendSection } from "@/components/home/sections";
import { getDictionary } from "@/i18n";
import { APP_NAME, CITY } from "@/lib/config";
import { getTodayInCastellon, formatDate } from "@/lib/time";
import { GUIDES } from "@/content/guides";
import { Section } from "@/components/common/section";

const QUICK = [
  { href: "/eventos?when=today", label: "Hoy", icon: Sun },
  { href: "/transporte", label: "Transporte", icon: Bus },
  { href: "/restaurantes", label: "Comer", icon: ForkKnife },
  { href: "/eventos", label: "Eventos", icon: CalendarBlank },
  { href: "/playas", label: "Playas", icon: Umbrella },
  { href: "/promociones", label: "Promos", icon: Tag },
  { href: "/alquileres", label: "Alquileres", icon: Key },
];

/** Foto de portada: Plaça Major y Ayuntamiento de Castelló (Joanbanjo, CC BY-SA 3.0, Wikimedia Commons). */
const HERO_PHOTO = {
  url: "https://upload.wikimedia.org/wikipedia/commons/thumb/6/68/Pla%C3%A7a_Major_de_Castell%C3%B3_de_la_Plana_i_ajuntament.JPG/1920px-Pla%C3%A7a_Major_de_Castell%C3%B3_de_la_Plana_i_ajuntament.JPG",
  credit: "Joanbanjo · CC BY-SA 3.0 · Wikimedia Commons",
  credit_url: "https://commons.wikimedia.org/wiki/File:Pla%C3%A7a_Major_de_Castell%C3%B3_de_la_Plana_i_ajuntament.JPG",
};

export default async function HomePage() {
  const dict = await getDictionary();
  const { today } = getTodayInCastellon();
  return (
    <>
      <section className="relative isolate overflow-hidden text-white">
        <Image src={HERO_PHOTO.url} alt="Plaça Major de Castelló de la Plana con el Ayuntamiento y la fuente" fill priority sizes="100vw" className="object-cover object-[center_35%]" />
        <div className="absolute inset-0 bg-gradient-to-r from-sea-deep/95 via-sea-deep/75 to-sea-deep/35" aria-hidden />
        <div className="absolute inset-x-0 bottom-0 h-24 bg-gradient-to-t from-sea-deep/60 to-transparent" aria-hidden />
        <div className="container-app relative pt-8 pb-16 sm:pt-14 sm:pb-20">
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
                    <Icon size={16} weight="duotone" aria-hidden /> {q.label}
                  </Link>
                </li>
              );
            })}
          </ul>
        </div>
        <p className="absolute right-3 bottom-1.5 text-[10px] text-white/70">Foto: <a href={HERO_PHOTO.credit_url} target="_blank" rel="noopener noreferrer" className="underline">{HERO_PHOTO.credit}</a></p>
      </section>

      {/* 1. Ahora: tiempo y transporte en directo */}
      <div className="container-app -mt-6 relative z-10 sm:-mt-8">
        <Suspense fallback={<BlockSkeleton className="h-52" />}>
          <WeatherSection />
        </Suspense>
      </div>
      <Suspense fallback={<div className="container-app"><BlockSkeleton className="h-40" /></div>}>
        <TransportSection />
      </Suspense>

      {/* 2. Hoy y este fin de semana */}
      <div className="bg-card/60 py-2">
        <Suspense fallback={<RowSkeleton />}>
          <TodayEventsSection />
        </Suspense>
        <Suspense fallback={<RowSkeleton />}>
          <WeekendSection />
        </Suspense>
      </div>

      {/* 3. Comer, promociones y playas */}
      <Suspense fallback={<RowSkeleton />}>
        <PromotionsSection />
      </Suspense>
      <Suspense fallback={<RowSkeleton />}>
        <FeaturedPlacesSection />
      </Suspense>
      <div className="bg-card/60 py-2">
        <Suspense fallback={<RowSkeleton count={3} />}>
          <BeachesSection />
        </Suspense>
      </div>

      {/* 4. Vivir en Castellón: alquileres, guías y noticias */}
      <Suspense fallback={<RowSkeleton />}>
        <LatestRentalsSection />
      </Suspense>
      <Section title="Guías de Castellón" subtitle="Con datos oficiales verificados" href="/guias" linkLabel="Todas las guías">
        <div className="container-app">
          <ul className="-mx-4 flex gap-3 overflow-x-auto px-4 pb-2 scrollbar-none sm:mx-0 sm:grid sm:grid-cols-2 sm:px-0 lg:grid-cols-5">
            {GUIDES.map((g) => (
              <li key={g.slug} className="w-[70vw] shrink-0 sm:w-auto">
                <Link href={`/guias/${g.slug}`} className="flex h-full flex-col overflow-hidden rounded-2xl bg-card ring-1 ring-foreground/[0.07] shadow-sm transition hover:bg-muted/40">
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
      <div className="bg-card/60 py-2">
        <Suspense fallback={<RowSkeleton />}>
          <NewsSection />
        </Suspense>
      </div>
      <MapCta />
      <p className="sr-only">{APP_NAME}</p>
    </>
  );
}
