import Link from "next/link";
import { Heart, PlusCircle } from "lucide-react";
import { Logo, LogoMark } from "@/components/common/logo";
import { LocaleSwitcher } from "@/components/common/locale-switcher";
import { HeaderSearch } from "@/components/layout/header-search";
import type { Dictionary } from "@/i18n/dictionaries";
import type { Locale } from "@/lib/schemas/common";

export function SiteHeader({ dict, locale }: { dict: Dictionary; locale: Locale }) {
  const nav = [
    { href: "/eventos", label: dict.nav.events },
    { href: "/restaurantes", label: dict.nav.restaurants },
    { href: "/promociones", label: dict.nav.promotions },
    { href: "/alquileres", label: dict.nav.rentals },
    { href: "/playas", label: dict.nav.beaches },
    { href: "/transporte", label: dict.nav.transport },
    { href: "/tiempo", label: dict.nav.weather },
    { href: "/mapa", label: dict.nav.map },
    { href: "/noticias", label: dict.nav.news },
  ];
  return (
    <header className="sticky top-0 z-40 border-b border-border/70 bg-background/85 backdrop-blur supports-[backdrop-filter]:bg-background/70">
      <div className="container-app flex h-14 items-center justify-between gap-3">
        <Link href="/" className="shrink-0" aria-label={dict.nav.home}>
          <span className="lg:hidden"><LogoMark /></span>
          <span className="hidden lg:inline-flex"><Logo /></span>
        </Link>
        <HeaderSearch placeholder={dict.home.searchPlaceholder} />
        <nav className="hidden items-center gap-1 lg:flex" aria-label="Principal">
          {nav.map((n) => (
            <Link key={n.href} href={n.href} className="rounded-full px-3 py-1.5 text-sm font-medium text-foreground/80 transition hover:bg-muted hover:text-foreground">
              {n.label}
            </Link>
          ))}
        </nav>
        <div className="flex shrink-0 items-center gap-1.5">
          <div className="hidden sm:block">
            <LocaleSwitcher current={locale} />
          </div>
          <Link href="/favoritos" aria-label={dict.nav.favorites} className="hidden size-9 items-center justify-center rounded-full hover:bg-muted sm:inline-flex">
            <Heart className="size-5" aria-hidden />
          </Link>
          <Link href="/publicar-alquiler" className="hidden items-center gap-1.5 rounded-full bg-sun px-3.5 py-2 text-sm font-semibold text-white shadow-sm transition hover:brightness-105 sm:inline-flex">
            <PlusCircle className="size-4" aria-hidden /> {dict.nav.publish}
          </Link>
        </div>
      </div>
    </header>
  );
}
