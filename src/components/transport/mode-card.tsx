import Image from "next/image";
import Link from "next/link";
import type { TransportPhoto } from "@/content/transport-media";
import { cn } from "@/lib/utils";

/**
 * Tarjeta de modo de transporte con fotografía real, título y datos clave sobre un degradado.
 * Un solo bloque visual por modo: sustituye a los recuadros con icono y texto disperso.
 */
export function ModeCard({ href, photo, title, meta, badge, compact = false, priority = false, className }: { href: string; photo: TransportPhoto; title: string; meta: string; badge?: string | null; compact?: boolean; priority?: boolean; className?: string }) {
  return (
    <Link href={href} className={cn("group relative block overflow-hidden rounded-3xl bg-sea-deep text-white shadow-md ring-1 ring-black/5 transition duration-300 hover:-translate-y-0.5 hover:shadow-xl", compact ? "aspect-[16/10]" : "aspect-[4/3] sm:aspect-[16/11]", className)}>
      <Image src={photo.url} alt={photo.alt} fill priority={priority} sizes="(max-width: 640px) 100vw, 33vw" className="object-cover transition duration-500 group-hover:scale-[1.04]" />
      <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/30 to-black/5" aria-hidden />
      {badge ? <span className="absolute top-3 left-3 inline-flex items-center gap-1.5 rounded-full bg-white/90 px-2.5 py-1 text-[11px] font-semibold text-pine shadow"><span className="size-1.5 rounded-full bg-pine animate-pulse" aria-hidden /> {badge}</span> : null}
      <div className={cn("absolute inset-x-0 bottom-0 p-4", compact && "p-3")}>
        <h3 className={cn("font-heading font-semibold leading-tight text-balance", compact ? "text-lg" : "text-xl sm:text-2xl")}>{title}</h3>
        <p className={cn("mt-1 text-white/85", compact ? "text-xs" : "text-sm")}>{meta}</p>
      </div>
      <span className="absolute right-2 bottom-1.5 text-[9px] text-white/50">Foto: {photo.credit.split(" · ")[0]}</span>
    </Link>
  );
}
