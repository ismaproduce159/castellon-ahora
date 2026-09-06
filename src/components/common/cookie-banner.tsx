"use client";
import Link from "next/link";
import { useSyncExternalStore } from "react";

const KEY = "castellon-ahora:cookie-consent:v1";
const listeners = new Set<() => void>();

function readConsent(): string | null {
  try {
    return window.localStorage.getItem(KEY);
  } catch {
    return "unavailable";
  }
}
function subscribe(cb: () => void) {
  listeners.add(cb);
  return () => listeners.delete(cb);
}

/**
 * Consentimiento de cookies (RGPD). Solo se usan cookies técnicas por defecto;
 * la analítica se activa únicamente con consentimiento explícito.
 */
export function CookieBanner() {
  // Snapshot de servidor "pending": el banner solo aparece tras hidratar sin decisión guardada
  const consent = useSyncExternalStore(subscribe, readConsent, () => "pending");
  if (consent !== null) return null;
  const decide = (analytics: boolean) => {
    try {
      window.localStorage.setItem(KEY, JSON.stringify({ analytics, at: new Date().toISOString() }));
      document.cookie = `ca_consent=${analytics ? "all" : "essential"}; path=/; max-age=${60 * 60 * 24 * 180}; SameSite=Lax`;
    } catch {
      /* ignore */
    }
    for (const l of listeners) l();
  };
  return (
    <div role="dialog" aria-live="polite" aria-label="Aviso de cookies" className="fixed inset-x-3 bottom-20 z-50 rounded-2xl border border-border bg-card p-4 shadow-xl sm:inset-x-auto sm:right-4 sm:bottom-4 sm:max-w-sm">
      <p className="text-sm text-muted-foreground">
        Usamos cookies técnicas imprescindibles. Solo con tu permiso activaremos analítica anónima para mejorar la web.{" "}
        <Link href="/cookies" className="underline">Más información sobre las cookies</Link>
      </p>
      <div className="mt-3 flex gap-2">
        <button type="button" onClick={() => decide(false)} className="h-9 flex-1 rounded-full border border-border text-sm font-medium hover:bg-muted">Solo necesarias</button>
        <button type="button" onClick={() => decide(true)} className="h-9 flex-1 rounded-full bg-primary text-sm font-medium text-primary-foreground hover:bg-primary/90">Aceptar</button>
      </div>
    </div>
  );
}

export function hasAnalyticsConsent(): boolean {
  try {
    const raw = window.localStorage.getItem(KEY);
    return raw ? Boolean((JSON.parse(raw) as { analytics: boolean }).analytics) : false;
  } catch {
    return false;
  }
}
