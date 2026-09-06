import { Locale } from "@/lib/schemas/common";

/**
 * Rutas localizadas: el español es el idioma raíz (`/eventos`); valencià e inglés usan
 * prefijo (`/va/eventos`, `/en/eventos`). El proxy reescribe el prefijo a la ruta real y
 * propaga el idioma en la cabecera `x-locale` y en la cookie `lang`.
 */
export const LOCALES: Locale[] = ["es", "va", "en"];
export const PREFIXED_LOCALES: Locale[] = ["va", "en"];
export const LOCALE_HEADER = "x-locale";

export function splitLocalePrefix(pathname: string): { locale: Locale; path: string } {
  const m = pathname.match(/^\/(va|en)(?=\/|$)/);
  if (!m) return { locale: "es", path: pathname };
  const rest = pathname.slice(m[0].length);
  return { locale: m[1] as Locale, path: rest === "" ? "/" : rest };
}

export function localizePath(path: string, locale: Locale): string {
  const { path: clean } = splitLocalePrefix(path);
  if (locale === "es") return clean;
  return clean === "/" ? `/${locale}` : `/${locale}${clean}`;
}

/** Etiqueta hreflang (BCP 47) de cada idioma: el valenciano no tiene código ISO 639-1 propio, se usa ca-ES-valencia. */
export const HREFLANG: Record<Locale, string> = { es: "es", va: "ca-ES-valencia", en: "en" };

/** Alternativas hreflang para un path canónico (sin prefijo). */
export function localeAlternates(path: string, base: string): Record<string, string> {
  const { path: clean } = splitLocalePrefix(path);
  return { [HREFLANG.es]: `${base}${clean}`, [HREFLANG.va]: `${base}${localizePath(clean, "va")}`, [HREFLANG.en]: `${base}${localizePath(clean, "en")}`, "x-default": `${base}${clean}` };
}
