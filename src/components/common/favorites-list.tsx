"use client";
import Link from "next/link";
import { Heart, Trash as Trash2 } from "@phosphor-icons/react";
import { removeFavorite, useFavorites, type FavoriteType } from "@/lib/favorites";

const HREF: Record<FavoriteType, (slug: string) => string> = {
  place: (s) => `/lugares/${s}`,
  event: (s) => `/eventos/${s}`,
  beach: (s) => `/playas/${s}`,
  rental: (s) => `/alquileres/${s}`,
  promotion: (s) => `/promociones/${s}`,
};
const LABEL: Record<FavoriteType, string> = { place: "Lugares", event: "Eventos", beach: "Playas", rental: "Alquileres", promotion: "Promociones" };

export function FavoritesList() {
  const favorites = useFavorites();
  if (favorites.length === 0) {
    return (
      <div className="rounded-2xl border border-dashed border-border px-6 py-12 text-center">
        <Heart className="mx-auto size-8 text-muted-foreground" aria-hidden />
        <p className="mt-3 font-medium">Todavía no has guardado nada</p>
        <p className="mt-1 text-sm text-muted-foreground">Pulsa el corazón en lugares, eventos, playas, alquileres o promociones. Se guardan en este dispositivo, sin cuenta.</p>
      </div>
    );
  }
  const groups = (Object.keys(LABEL) as FavoriteType[]).map((t) => ({ type: t, items: favorites.filter((f) => f.type === t) })).filter((g) => g.items.length);
  return (
    <div className="space-y-6">
      {groups.map((g) => (
        <section key={g.type}>
          <h2 className="mb-2 text-lg font-semibold">{LABEL[g.type]} <span className="text-sm font-normal text-muted-foreground">({g.items.length})</span></h2>
          <ul className="divide-y divide-border overflow-hidden rounded-2xl bg-card ring-1 ring-foreground/[0.07] shadow-sm">
            {g.items.map((f) => (
              <li key={`${f.type}-${f.id}`} className="flex items-center gap-3 px-4 py-3">
                <Link href={HREF[f.type](f.slug)} className="min-w-0 flex-1">
                  <p className="truncate font-medium">{f.title}</p>
                  {f.subtitle ? <p className="truncate text-xs text-muted-foreground">{f.subtitle}</p> : null}
                </Link>
                <button type="button" aria-label="Quitar" onClick={() => removeFavorite(f.type, f.id)} className="inline-flex size-8 items-center justify-center rounded-full text-muted-foreground hover:bg-muted hover:text-destructive">
                  <Trash2 className="size-4" aria-hidden />
                </button>
              </li>
            ))}
          </ul>
        </section>
      ))}
    </div>
  );
}
