"use client";
import { DeviceMobile, X } from "@phosphor-icons/react";
import { useEffect, useState } from "react";
import { APP_NAME } from "@/lib/config";
import { isNativeApp } from "@/lib/native";

interface BeforeInstallPromptEvent extends Event {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: "accepted" | "dismissed" }>;
}

const KEY = "castellon-ahora:install-prompt:v1";
const CONSENT_KEY = "castellon-ahora:cookie-consent:v1";

/**
 * Invitación a instalar la PWA (solo móvil/tablet, navegadores con `beforeinstallprompt`).
 * Aparece una vez decidido el aviso de cookies, se puede descartar y no vuelve a salir en 30 días.
 */
export function InstallPrompt() {
  const [event, setEvent] = useState<BeforeInstallPromptEvent | null>(null);
  useEffect(() => {
    if (isNativeApp()) return; // ya es la app instalada
    try {
      const dismissed = window.localStorage.getItem(KEY);
      if (dismissed && Date.now() - Number(dismissed) < 30 * 24 * 60 * 60 * 1000) return;
      if (!window.localStorage.getItem(CONSENT_KEY)) return;
    } catch {
      return;
    }
    if (window.matchMedia("(display-mode: standalone)").matches) return;
    const onPrompt = (e: Event) => {
      e.preventDefault();
      setEvent(e as BeforeInstallPromptEvent);
    };
    window.addEventListener("beforeinstallprompt", onPrompt);
    return () => window.removeEventListener("beforeinstallprompt", onPrompt);
  }, []);
  if (!event) return null;
  const dismiss = () => {
    try {
      window.localStorage.setItem(KEY, String(Date.now()));
    } catch {
      /* ignore */
    }
    setEvent(null);
  };
  const install = async () => {
    await event.prompt();
    const { outcome } = await event.userChoice;
    if (outcome === "accepted") setEvent(null);
    else dismiss();
  };
  return (
    <div role="dialog" aria-label="Instalar la aplicación" className="fixed inset-x-3 bottom-20 z-50 flex items-center gap-3 rounded-2xl border border-border bg-card p-3 shadow-xl lg:hidden">
      <span className="inline-flex size-10 shrink-0 items-center justify-center rounded-xl bg-sea/10 text-sea">
        <DeviceMobile size={22} weight="duotone" aria-hidden />
      </span>
      <div className="min-w-0 flex-1">
        <p className="text-sm font-semibold">Lleva {APP_NAME} en tu móvil</p>
        <p className="text-xs text-muted-foreground">Horarios, eventos y promociones a un toque, sin pasar por la tienda.</p>
      </div>
      <button type="button" onClick={install} className="btn btn-primary btn-sm">Instalar</button>
      <button type="button" onClick={dismiss} aria-label="Cerrar" className="inline-flex size-8 shrink-0 items-center justify-center rounded-full text-muted-foreground hover:bg-muted">
        <X size={16} aria-hidden />
      </button>
    </div>
  );
}
