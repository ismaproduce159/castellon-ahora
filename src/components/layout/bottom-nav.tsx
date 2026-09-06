"use client";
import { Bus, Compass, House, MapTrifold, Tag } from "@phosphor-icons/react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { cn } from "@/lib/utils";

const ITEMS = [
  { href: "/", label: "Inicio", icon: House, match: (p: string) => p === "/" },
  { href: "/transporte", label: "Transporte", icon: Bus, match: (p: string) => p.startsWith("/transporte") },
  { href: "/explorar", label: "Explorar", icon: Compass, match: (p: string) => /^\/(explorar|eventos|lugares|restaurantes|playas|noticias|buscar|guias|alquileres|publicar)/.test(p) },
  { href: "/mapa", label: "Mapa", icon: MapTrifold, match: (p: string) => p.startsWith("/mapa") },
  { href: "/promociones", label: "Promos", icon: Tag, match: (p: string) => p.startsWith("/promociones") },
];

export function BottomNav() {
  const pathname = usePathname() ?? "/";
  if (pathname.startsWith("/admin")) return null;
  return (
    <nav aria-label="Navegación móvil" className="fixed inset-x-0 bottom-0 z-40 border-t border-border bg-background/95 backdrop-blur safe-bottom lg:hidden">
      <ul className="grid grid-cols-5">
        {ITEMS.map((it) => {
          const active = it.match(pathname);
          const Icon = it.icon;
          return (
            <li key={it.href}>
              <Link href={it.href} aria-current={active ? "page" : undefined} className={cn("flex flex-col items-center gap-0.5 py-2 text-[11px] font-medium transition", active ? "text-sea" : "text-muted-foreground hover:text-foreground")}>
                <Icon size={24} weight={active ? "fill" : "duotone"} aria-hidden />
                {it.label}
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
