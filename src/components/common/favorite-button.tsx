"use client";
import { Heart } from "@phosphor-icons/react";
import { toggleFavorite, useIsFavorite, type FavoriteType } from "@/lib/favorites";
import { cn } from "@/lib/utils";

interface Props {
  type: FavoriteType;
  id: string;
  slug: string;
  title: string;
  subtitle?: string | null;
  image?: string | null;
  className?: string;
  size?: "sm" | "md";
  showLabel?: boolean;
}

export function FavoriteButton({ type, id, slug, title, subtitle, image, className, size = "md", showLabel = false }: Props) {
  const saved = useIsFavorite(type, id);
  return (
    <button
      type="button"
      aria-pressed={saved}
      aria-label={saved ? "Quitar de favoritos" : "Guardar en favoritos"}
      onClick={(e) => {
        e.preventDefault();
        e.stopPropagation();
        toggleFavorite({ type, id, slug, title, subtitle, image });
      }}
      className={cn(
        "inline-flex items-center gap-1.5 rounded-full border border-border bg-background/90 text-sm font-medium backdrop-blur transition-colors hover:bg-muted",
        size === "sm" ? "size-8 justify-center" : showLabel ? "h-9 px-3" : "size-9 justify-center",
        saved && "border-coral/40 text-coral",
        className,
      )}
    >
      <Heart className={cn("size-4", saved && "fill-current")} aria-hidden />
      {showLabel ? <span>{saved ? "Guardado" : "Guardar"}</span> : null}
    </button>
  );
}
