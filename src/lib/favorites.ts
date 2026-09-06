"use client";
import { useSyncExternalStore } from "react";

/**
 * Favoritos sin cuenta: localStorage. Preparado para sincronizar con Supabase
 * (tabla user_favorites) cuando el usuario inicie sesión.
 */
export type FavoriteType = "place" | "event" | "beach" | "rental" | "promotion";
export interface Favorite {
  type: FavoriteType;
  id: string;
  slug: string;
  title: string;
  subtitle?: string | null;
  image?: string | null;
  saved_at: string;
}

const KEY = "castellon-ahora:favorites:v1";
const listeners = new Set<() => void>();
let cache: Favorite[] | null = null;
const EMPTY: Favorite[] = [];

function read(): Favorite[] {
  if (cache) return cache;
  try {
    const raw = typeof window !== "undefined" ? window.localStorage.getItem(KEY) : null;
    cache = raw ? (JSON.parse(raw) as Favorite[]) : [];
  } catch {
    cache = [];
  }
  return cache;
}

function write(next: Favorite[]) {
  cache = next;
  try {
    window.localStorage.setItem(KEY, JSON.stringify(next));
  } catch {
    /* almacenamiento no disponible */
  }
  for (const l of listeners) l();
}

export function getFavorites(): Favorite[] {
  return read();
}

export function isFavorite(type: FavoriteType, id: string): boolean {
  return read().some((f) => f.type === type && f.id === id);
}

export function toggleFavorite(fav: Omit<Favorite, "saved_at">): boolean {
  const current = read();
  const exists = current.some((f) => f.type === fav.type && f.id === fav.id);
  write(exists ? current.filter((f) => !(f.type === fav.type && f.id === fav.id)) : [{ ...fav, saved_at: new Date().toISOString() }, ...current]);
  return !exists;
}

export function removeFavorite(type: FavoriteType, id: string) {
  write(read().filter((f) => !(f.type === type && f.id === id)));
}

function subscribe(cb: () => void) {
  listeners.add(cb);
  const onStorage = (e: StorageEvent) => {
    if (e.key === KEY) {
      cache = null;
      cb();
    }
  };
  window.addEventListener("storage", onStorage);
  return () => {
    listeners.delete(cb);
    window.removeEventListener("storage", onStorage);
  };
}

export function useFavorites(): Favorite[] {
  return useSyncExternalStore(subscribe, read, () => EMPTY);
}

export function useIsFavorite(type: FavoriteType, id: string): boolean {
  return useSyncExternalStore(subscribe, () => isFavorite(type, id), () => false);
}
