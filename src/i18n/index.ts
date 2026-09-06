import "server-only";
import { cookies } from "next/headers";
import { DEFAULT_LOCALE } from "@/lib/config";
import { Locale } from "@/lib/schemas/common";
import { dictionaries, type Dictionary } from "./dictionaries";

export const LOCALE_COOKIE = "lang";

export async function getLocale(): Promise<Locale> {
  try {
    const value = (await cookies()).get(LOCALE_COOKIE)?.value;
    const parsed = Locale.safeParse(value);
    return parsed.success ? parsed.data : DEFAULT_LOCALE;
  } catch {
    return DEFAULT_LOCALE;
  }
}

export async function getDictionary(locale?: Locale): Promise<Dictionary> {
  return dictionaries[locale ?? (await getLocale())];
}

export type { Dictionary };
