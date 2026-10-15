/**
 * Detección de la app nativa (Capacitor) desde el navegador. La web es la misma en el navegador y en la app:
 * estas funciones permiten activar lo nativo (compartir, enlaces externos, botón atrás) solo dentro de la app.
 * Los plugins se cargan con import() dinámico para no pesar en la web normal.
 */
export type NativePlatform = "android" | "ios" | "web";

interface CapacitorGlobal {
  isNativePlatform?: () => boolean;
  getPlatform?: () => string;
}

function capacitor(): CapacitorGlobal | undefined {
  if (typeof window === "undefined") return undefined;
  return (window as unknown as { Capacitor?: CapacitorGlobal }).Capacitor;
}

export function isNativeApp(): boolean {
  return Boolean(capacitor()?.isNativePlatform?.());
}

export function nativePlatform(): NativePlatform {
  if (!isNativeApp()) return "web";
  const p = capacitor()?.getPlatform?.();
  return p === "ios" || p === "android" ? p : "web";
}

/** Marca de User-Agent que añade la app (capacitor.config.ts → appendUserAgent). Sirve también en el servidor. */
export const NATIVE_UA_MARK = "CastellonAhoraApp";

/** Plataforma nativa a partir del User-Agent (para componentes de servidor). */
export function nativePlatformFromUserAgent(ua: string | null | undefined): NativePlatform {
  if (!ua || !ua.includes(NATIVE_UA_MARK)) return "web";
  if (/iPhone|iPad|iPod|Macintosh/.test(ua)) return "ios";
  if (/Android/.test(ua)) return "android";
  return "web";
}

/**
 * Hosts que se abren fuera de la app con la aplicación del sistema (WhatsApp, Maps, Play/App Store),
 * en lugar del navegador integrado.
 */
const SYSTEM_APP_HOSTS = [/(^|\.)wa\.me$/, /(^|\.)whatsapp\.com$/, /(^|\.)maps\.google\.[a-z.]+$/, /^maps\.apple\.com$/, /(^|\.)play\.google\.com$/, /^apps\.apple\.com$/, /^www\.google\.[a-z.]+$/];

export type ExternalTarget = "inside" | "system" | "browser" | "scheme";

/** Decide cómo abrir una URL dentro de la app: navegación interna, app del sistema, navegador integrado o esquema (tel:, mailto:). */
export function classifyUrl(href: string, currentOrigin: string): ExternalTarget {
  let url: URL;
  try {
    url = new URL(href, currentOrigin);
  } catch {
    return "inside";
  }
  if (url.protocol !== "http:" && url.protocol !== "https:") return "scheme";
  if (url.origin === currentOrigin) return "inside";
  if (SYSTEM_APP_HOSTS.some((re) => re.test(url.hostname))) return "system";
  return "browser";
}
