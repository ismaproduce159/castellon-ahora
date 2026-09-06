import "server-only";
import { cookies, headers } from "next/headers";
import { DEFAULT_LOCALE } from "@/lib/config";
import { Locale } from "@/lib/schemas/common";
import { dictionaries, type Dictionary } from "./dictionaries";
import { LOCALE_HEADER } from "./routing";

export const LOCALE_COOKIE = "lang";

/** Idioma de la petición: prefijo de URL (cabecera x-locale del proxy) > cookie > por defecto. */
export async function getLocale(): Promise<Locale> {
  try {
    const fromHeader = Locale.safeParse((await headers()).get(LOCALE_HEADER));
    if (fromHeader.success) return fromHeader.data;
    const fromCookie = Locale.safeParse((await cookies()).get(LOCALE_COOKIE)?.value);
    return fromCookie.success ? fromCookie.data : DEFAULT_LOCALE;
  } catch {
    return DEFAULT_LOCALE;
  }
}

export async function getDictionary(locale?: Locale): Promise<Dictionary> {
  return dictionaries[locale ?? (await getLocale())];
}

export type { Dictionary };
