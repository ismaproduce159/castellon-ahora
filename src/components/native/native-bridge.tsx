"use client";
import { useRouter } from "next/navigation";
import { useEffect } from "react";
import { classifyUrl, isNativeApp, nativePlatform } from "@/lib/native";

/**
 * Integración con la app nativa (Capacitor). En el navegador no hace nada.
 *  - Oculta el splash en cuanto la web está lista y ajusta la barra de estado.
 *  - Botón «atrás» de Android: vuelve en el historial o cierra la app desde la portada.
 *  - Enlaces externos: WhatsApp/Maps en su app, el resto en el navegador integrado; la web propia se queda dentro.
 *  - Enlaces profundos (App Links / Universal Links) abren la ruta correspondiente.
 */
export function NativeBridge() {
  const router = useRouter();

  useEffect(() => {
    if (!isNativeApp()) return;
    const platform = nativePlatform();
    const root = document.documentElement;
    root.classList.add("native-app", `native-${platform}`);

    const cleanups: Array<() => void> = [];
    let cancelled = false;

    const openExternal = async (href: string): Promise<boolean> => {
      const kind = classifyUrl(href, window.location.origin);
      if (kind === "inside" || kind === "scheme") return false;
      if (kind === "system") {
        // Navegar a un host no permitido hace que Capacitor lo entregue al sistema (abre WhatsApp, Maps…)
        window.location.href = href;
        return true;
      }
      const { Browser } = await import("@capacitor/browser");
      await Browser.open({ url: href, presentationStyle: "popover", toolbarColor: "#1d3f5c" });
      return true;
    };

    const onClick = (e: MouseEvent) => {
      if (e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
      const a = (e.target as Element | null)?.closest?.("a[href]") as HTMLAnchorElement | null;
      if (!a || a.hasAttribute("download")) return;
      const kind = classifyUrl(a.href, window.location.origin);
      if (kind === "inside" || kind === "scheme") return;
      e.preventDefault();
      void openExternal(a.href);
    };
    document.addEventListener("click", onClick, true);
    cleanups.push(() => document.removeEventListener("click", onClick, true));

    const originalOpen = window.open;
    window.open = ((url?: string | URL, target?: string, features?: string) => {
      const href = url ? String(url) : "";
      if (href && classifyUrl(href, window.location.origin) !== "inside") {
        void openExternal(href);
        return null;
      }
      return originalOpen.call(window, url, target, features);
    }) as typeof window.open;
    cleanups.push(() => {
      window.open = originalOpen;
    });

    (async () => {
      const [{ App }, { SplashScreen }, { StatusBar, Style }] = await Promise.all([import("@capacitor/app"), import("@capacitor/splash-screen"), import("@capacitor/status-bar")]);
      if (cancelled) return;
      await SplashScreen.hide({ fadeOutDuration: 200 }).catch(() => undefined);
      if (platform === "ios") await StatusBar.setStyle({ style: Style.Light }).catch(() => undefined);

      const back = await App.addListener("backButton", ({ canGoBack }) => {
        const path = window.location.pathname;
        if (canGoBack && path !== "/") window.history.back();
        else void App.exitApp();
      });
      const deepLink = await App.addListener("appUrlOpen", ({ url }) => {
        try {
          const u = new URL(url);
          router.push(`${u.pathname}${u.search}${u.hash}`);
        } catch {
          /* URL no válida */
        }
      });
      cleanups.push(() => void back.remove(), () => void deepLink.remove());
    })().catch(() => undefined);

    return () => {
      cancelled = true;
      for (const c of cleanups) c();
    };
  }, [router]);

  return null;
}
