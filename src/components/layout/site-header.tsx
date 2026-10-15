import Link from "next/link";
import { Heart, PlusCircle } from "@phosphor-icons/react/dist/ssr";
import { Logo, LogoMark } from "@/components/common/logo";
import { LocaleSwitcher } from "@/components/common/locale-switcher";
import { HeaderSearch } from "@/components/layout/header-search";
import { NavLinks, type NavItem } from "@/components/layout/nav-links";
import type { Dictionary } from "@/i18n/dictionaries";
import type { Locale } from "@/lib/schemas/common";

export function SiteHeader({ dict, locale }: { dict: Dictionary; locale: Locale }) {
  // Los dos últimos solo caben a partir de 1280 px; en portátiles pequeños siguen accesibles desde Explorar y el pie.
  const nav: NavItem[] = [
    { href: "/eventos", label: dict.nav.events },
    { href: "/transporte", label: dict.nav.transport },
    { href: "/restaurantes", label: dict.nav.restaurants },
    { href: "/playas", label: dict.nav.beaches },
    { href: "/promociones", label: dict.nav.promotions },
    { href: "/alquileres", label: dict.nav.rentals },
    { href: "/mapa", label: dict.nav.map },
    { href: "/tiempo", label: dict.nav.weather, wide: true },
    { href: "/guias", label: "Guías", wide: true },
  ];
  return (
    <header className="safe-top sticky top-0 z-40 border-b border-border/70 bg-background/85 backdrop-blur supports-[backdrop-filter]:bg-background/70">
      <div className="mx-auto flex h-14 w-full max-w-7xl items-center justify-between gap-3 px-4 sm:px-6">
        <Link href="/" className="shrink-0" aria-label={dict.nav.home}>
          <span className="lg:hidden"><LogoMark /></span>
          <span className="hidden lg:inline-flex"><Logo /></span>
        </Link>
        <HeaderSearch placeholder={dict.home.searchPlaceholder} />
        <nav className="hidden items-center gap-0.5 lg:flex" aria-label="Principal">
          <NavLinks items={nav} />
        </nav>
        <div className="flex shrink-0 items-center gap-1.5">
          <div className="hidden sm:max-lg:block xl:block">
            <LocaleSwitcher current={locale} />
          </div>
          <Link href="/favoritos" aria-label={dict.nav.favorites} className="hidden size-9 items-center justify-center rounded-full hover:bg-muted sm:inline-flex">
            <Heart className="size-5" weight="duotone" aria-hidden />
          </Link>
          <Link href="/publicar-alquiler" className="hidden items-center gap-1.5 rounded-full bg-sun px-3.5 py-2 text-sm font-semibold text-white shadow-sm transition hover:brightness-105 sm:inline-flex">
            <PlusCircle className="size-4" weight="fill" aria-hidden /> {dict.nav.publish}
          </Link>
        </div>
      </div>
    </header>
  );
}
