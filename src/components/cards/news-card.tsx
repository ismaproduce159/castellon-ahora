import Image from "next/image";
import { ArrowSquareOut as ExternalLink, Newspaper } from "@phosphor-icons/react/dist/ssr";
import type { News } from "@/lib/schemas";
import { formatDate } from "@/lib/time";
import { cn } from "@/lib/utils";

export function NewsCard({ news, className, horizontal = false }: { news: News; className?: string; horizontal?: boolean }) {
  return (
    <article className={cn("group relative overflow-hidden rounded-2xl bg-card ring-1 ring-foreground/[0.07] shadow-sm card-hover", horizontal ? "flex gap-3 p-3" : "flex flex-col", className)}>
      <div className={cn("relative shrink-0 bg-muted", horizontal ? "size-24 rounded-xl" : "aspect-[16/9]")}>
        {news.image_url ? (
          <Image src={news.image_url} alt="" fill sizes={horizontal ? "96px" : "(max-width: 640px) 80vw, 33vw"} className={cn("object-cover", horizontal && "rounded-xl")} />
        ) : (
          <div className="flex h-full items-center justify-center text-muted-foreground">
            <Newspaper className="size-8" aria-hidden />
          </div>
        )}
      </div>
      <div className={cn("flex flex-1 flex-col gap-1", horizontal ? "" : "p-3")}>
        <p className="text-xs font-semibold text-sea">
          {news.category ?? "Ayuntamiento"} · {formatDate(news.published_at, "es", { day: "numeric", month: "short" })}
        </p>
        <h3 className="line-clamp-2 leading-snug font-semibold">{news.title}</h3>
        {!horizontal && news.summary ? <p className="line-clamp-3 text-sm text-muted-foreground">{news.summary}</p> : null}
        <a href={news.source_url ?? "#"} target="_blank" rel="noopener noreferrer" className="mt-auto inline-flex items-center gap-1 pt-1 text-xs font-semibold text-sea hover:underline">
          Leer fuente oficial <ExternalLink className="size-3" aria-hidden />
          <span className="absolute inset-0" aria-hidden />
        </a>
      </div>
    </article>
  );
}
