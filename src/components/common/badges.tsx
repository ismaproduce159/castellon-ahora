import { BadgeCheck, Clock, ExternalLink, FlaskConical, Megaphone, Sparkles, Star } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { cn } from "@/lib/utils";
import { timeAgo } from "@/lib/time";

export function SourceBadge({ name, url, className }: { name: string; url?: string | null; className?: string }) {
  const content = (
    <span className={cn("inline-flex items-center gap-1 text-xs text-muted-foreground", className)}>
      Fuente: <span className="font-medium text-foreground/80">{name}</span>
      {url ? <ExternalLink className="size-3" aria-hidden /> : null}
    </span>
  );
  return url ? (
    <a href={url} target="_blank" rel="noopener noreferrer nofollow" className="hover:underline">
      {content}
    </a>
  ) : (
    content
  );
}

export function SponsoredBadge({ className }: { className?: string }) {
  return (
    <Badge variant="outline" className={cn("bg-background/80 text-muted-foreground", className)}>
      <Megaphone /> Patrocinado
    </Badge>
  );
}

export function FeaturedBadge({ className }: { className?: string }) {
  return (
    <Badge className={cn("bg-sun text-white", className)}>
      <Star /> Destacado
    </Badge>
  );
}

export function VerifiedBadge({ label = "Verificado", className }: { label?: string; className?: string }) {
  return (
    <Badge className={cn("bg-pine text-white", className)} title="La plataforma ha realizado comprobaciones administrativas básicas. No acredita titularidad.">
      <BadgeCheck /> {label}
    </Badge>
  );
}

export function WebExclusiveBadge({ className }: { className?: string }) {
  return (
    <Badge className={cn("gradient-sun text-white font-semibold tracking-wide", className)}>
      <Sparkles /> EXCLUSIVO WEB
    </Badge>
  );
}

export function DemoBadge({ className }: { className?: string }) {
  return (
    <Badge variant="destructive" className={cn("", className)} title="Dato ficticio de desarrollo">
      <FlaskConical /> DEMO
    </Badge>
  );
}

export function FreeBadge({ className }: { className?: string }) {
  return <Badge className={cn("bg-pine/15 text-pine", className)}>Gratis</Badge>;
}

/** "Actualizado hace X minutos" para contenido automatizado. */
export function FreshnessIndicator({ date, sourceName, sourceUrl, className }: { date: string | Date | null | undefined; sourceName?: string; sourceUrl?: string | null; className?: string }) {
  if (!date && !sourceName) return null;
  return (
    <div className={cn("flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-muted-foreground", className)}>
      {date ? (
        <span className="inline-flex items-center gap-1">
          <Clock className="size-3" aria-hidden /> Actualizado {timeAgo(date)}
        </span>
      ) : null}
      {sourceName ? <SourceBadge name={sourceName} url={sourceUrl} /> : null}
    </div>
  );
}
