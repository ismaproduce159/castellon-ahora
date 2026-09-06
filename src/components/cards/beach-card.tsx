import Image from "next/image";
import Link from "next/link";
import { Umbrella } from "@phosphor-icons/react/dist/ssr";
import { FavoriteButton } from "@/components/common/favorite-button";
import type { Beach } from "@/lib/schemas";
import { cn } from "@/lib/utils";

export function BeachCard({ beach, className }: { beach: Beach; className?: string }) {
  return (
    <article className={cn("group relative flex flex-col overflow-hidden rounded-2xl bg-card ring-1 ring-foreground/[0.07] shadow-sm card-hover", className)}>
      <Link href={`/playas/${beach.slug}`} className="absolute inset-0 z-10" aria-label={beach.name} />
      <div className="relative aspect-[16/10] bg-muted">
        {beach.image_url ? (
          <Image src={beach.image_url} alt="" title={beach.image_credit ?? undefined} fill sizes="(max-width: 640px) 80vw, 33vw" className="object-cover transition duration-500 group-hover:scale-[1.03]" />
        ) : (
          <div className="flex h-full items-center justify-center bg-gradient-to-br from-sea/80 to-sand text-white">
            <Umbrella className="size-10" aria-hidden />
          </div>
        )}
        <div className="absolute top-2 right-2 z-20">
          <FavoriteButton type="beach" id={beach.id} slug={beach.slug} title={beach.name} subtitle="Playa" image={beach.image_url} size="sm" />
        </div>
      </div>
      <div className="p-3">
        <h3 className="font-semibold">{beach.name}</h3>
        <p className="mt-1 line-clamp-2 text-sm text-muted-foreground">{beach.description}</p>
        {beach.services.length ? <p className="mt-2 line-clamp-1 text-xs text-muted-foreground">{beach.services.slice(0, 4).join(" · ")}</p> : null}
      </div>
    </article>
  );
}
