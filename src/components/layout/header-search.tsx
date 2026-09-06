"use client";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import { SearchBar } from "@/components/common/search-bar";
import { cn } from "@/lib/utils";

/** Marca el buscador grande de una página: mientras esté a la vista, el de la cabecera se oculta. */
export const HERO_SEARCH_ATTR = "data-hero-search";

/**
 * Búsqueda compacta integrada en la cabecera sticky (solo móvil/tablet).
 * Se oculta donde ya hay un buscador propio a la vista (/buscar, portada sin desplazar) y en el panel de administración.
 */
export function HeaderSearch({ placeholder }: { placeholder: string }) {
  const pathname = usePathname() ?? "/";
  // Se guarda la ruta observada para que un cambio de página vuelva a mostrar la barra sin un setState síncrono
  const [hero, setHero] = useState<{ pathname: string; visible: boolean } | null>(null);
  const heroVisible = hero?.pathname === pathname && hero.visible;
  useEffect(() => {
    const el = document.querySelector(`[${HERO_SEARCH_ATTR}]`);
    if (!el || typeof IntersectionObserver === "undefined") return;
    const io = new IntersectionObserver(([entry]) => setHero({ pathname, visible: entry.isIntersecting }), { rootMargin: "-56px 0px 0px 0px" });
    io.observe(el);
    return () => io.disconnect();
  }, [pathname]);
  if (/^\/(va\/|en\/)?buscar/.test(pathname) || pathname.startsWith("/admin")) return null;
  return <SearchBar size="sm" placeholder={placeholder} className={cn("min-w-0 flex-1 transition-opacity duration-200 lg:hidden", heroVisible && "pointer-events-none opacity-0")} aria-hidden={heroVisible || undefined} />;
}
