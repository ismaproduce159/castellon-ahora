"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { TabIcon, type TabIconName } from "@/components/layout/tab-icons";
import { isNativeApp } from "@/lib/native";
import { cn } from "@/lib/utils";

const ITEMS: Array<{ href: string; label: string; icon: TabIconName; match: (p: string) => boolean }> = [
  { href: "/", label: "Inicio", icon: "home", match: (p: string) => p === "/" },
  { href: "/transporte", label: "Transporte", icon: "transport", match: (p: string) => p.startsWith("/transporte") || p.startsWith("/cerca") },
  { href: "/explorar", label: "Explorar", icon: "explore", match: (p: string) => /^\/(explorar|eventos|lugares|restaurantes|playas|noticias|buscar|guias|alquileres|publicar|tiempo)/.test(p) },
  { href: "/mapa", label: "Mapa", icon: "map", match: (p: string) => p.startsWith("/mapa") },
  { href: "/promociones", label: "Promos", icon: "promos", match: (p: string) => p.startsWith("/promociones") },
];

/** Vibración corta al cambiar de pestaña, solo dentro de la app nativa. */
function tapFeedback() {
  if (!isNativeApp()) return;
  import("@capacitor/haptics")
    .then(({ Haptics, ImpactStyle }) => Haptics.impact({ style: ImpactStyle.Light }))
    .catch(() => undefined);
}

/**
 * Barra de pestañas inferior (móvil y tablet), con el aspecto de una app nativa:
 * la pestaña activa lleva el icono relleno dentro de una píldora de color (estilo Material 3 / iOS),
 * zona táctil completa de 64 px, respuesta visual al pulsar y vibración ligera en la app.
 */
export function BottomNav() {
  const pathname = (usePathname() ?? "/").replace(/^\/(va|en)(?=\/|$)/, "") || "/";
  if (pathname.startsWith("/admin")) return null;
  return (
    <nav aria-label="Navegación principal" className="fixed inset-x-0 bottom-0 z-40 border-t border-border/60 bg-background/90 shadow-[0_-8px_24px_-16px_oklch(0.32_0.09_240/0.35)] backdrop-blur-xl safe-bottom lg:hidden">
      <ul className="mx-auto grid max-w-lg grid-cols-5 px-1">
        {ITEMS.map((it) => {
          const active = it.match(pathname);
          return (
            <li key={it.href}>
              <Link
                href={it.href}
                onClick={active ? undefined : tapFeedback}
                aria-current={active ? "page" : undefined}
                className="group flex h-16 flex-col items-center justify-center gap-1 outline-none select-none"
              >
                <span
                  className={cn(
                    "flex h-8 w-16 items-center justify-center rounded-full transition-all duration-200 ease-out group-active:scale-90 group-focus-visible:ring-2 group-focus-visible:ring-sea/40",
                    active ? "bg-sea/15 text-sea-deep" : "text-muted-foreground group-hover:bg-muted",
                  )}
                >
                  <TabIcon name={it.icon} active={active} />
                </span>
                <span className={cn("text-[11px] leading-none tracking-tight transition-colors", active ? "font-bold text-sea-deep" : "font-medium text-muted-foreground")}>{it.label}</span>
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
