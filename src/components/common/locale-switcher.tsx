"use client";
import { Languages } from "lucide-react";
import { useRouter } from "next/navigation";
import { useTransition } from "react";
import { LOCALE_LABELS } from "@/i18n/dictionaries";
import type { Locale } from "@/lib/schemas/common";

export function LocaleSwitcher({ current }: { current: Locale }) {
  const router = useRouter();
  const [pending, start] = useTransition();
  return (
    <label className="inline-flex items-center gap-1 text-xs text-muted-foreground">
      <Languages className="size-4" aria-hidden />
      <span className="sr-only">Idioma</span>
      <select
        value={current}
        disabled={pending}
        onChange={(e) => {
          document.cookie = `lang=${e.target.value}; path=/; max-age=${60 * 60 * 24 * 365}; SameSite=Lax`;
          start(() => router.refresh());
        }}
        className="rounded-md border border-transparent bg-transparent py-1 text-xs font-medium text-foreground hover:border-border"
      >
        {(Object.keys(LOCALE_LABELS) as Locale[]).map((l) => (
          <option key={l} value={l}>
            {LOCALE_LABELS[l]}
          </option>
        ))}
      </select>
    </label>
  );
}
