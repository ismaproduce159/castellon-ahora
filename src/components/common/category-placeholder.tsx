import { Baby, Barbell, Bed, BeerStein, Bank, Bus, Camera, Coffee, ForkKnife, Fish, Heartbeat, Martini, MusicNotes, Palette, Park, ShoppingBag, Tree, Umbrella, Wine, Wrench, BowlFood } from "@phosphor-icons/react/dist/ssr";
import type { Icon as PhosphorIcon } from "@phosphor-icons/react";
import Image from "next/image";
import { categoryPhoto } from "@/content/category-media";
import type { PlaceCategorySlug } from "@/lib/schemas";
import { cn } from "@/lib/utils";

/** Icono y tono por categoría para fichas sin foto: ningún dato inventado, solo una señal visual de qué es el sitio. */
const STYLE: Record<PlaceCategorySlug, { icon: PhosphorIcon; tone: string }> = {
  restaurantes: { icon: ForkKnife, tone: "from-orange-200 to-amber-100 text-orange-700" },
  arroces: { icon: BowlFood, tone: "from-amber-200 to-yellow-100 text-amber-700" },
  tapas: { icon: ForkKnife, tone: "from-rose-200 to-orange-100 text-rose-700" },
  sushi: { icon: Fish, tone: "from-red-200 to-rose-100 text-red-700" },
  cafeterias: { icon: Coffee, tone: "from-stone-300 to-amber-100 text-stone-700" },
  bares: { icon: BeerStein, tone: "from-yellow-200 to-amber-100 text-yellow-800" },
  "beach-clubs": { icon: Wine, tone: "from-cyan-200 to-sky-100 text-cyan-800" },
  pubs: { icon: Martini, tone: "from-violet-200 to-fuchsia-100 text-violet-700" },
  discotecas: { icon: MusicNotes, tone: "from-fuchsia-200 to-purple-100 text-fuchsia-700" },
  hoteles: { icon: Bed, tone: "from-indigo-200 to-blue-100 text-indigo-700" },
  compras: { icon: ShoppingBag, tone: "from-pink-200 to-rose-100 text-pink-700" },
  cultura: { icon: Palette, tone: "from-purple-200 to-indigo-100 text-purple-700" },
  monumentos: { icon: Bank, tone: "from-stone-300 to-stone-100 text-stone-700" },
  museos: { icon: Bank, tone: "from-slate-300 to-slate-100 text-slate-700" },
  parques: { icon: Tree, tone: "from-green-200 to-lime-100 text-green-800" },
  playas: { icon: Umbrella, tone: "from-sky-200 to-cyan-100 text-sky-800" },
  turismo: { icon: Camera, tone: "from-teal-200 to-emerald-100 text-teal-800" },
  deporte: { icon: Barbell, tone: "from-lime-200 to-green-100 text-lime-800" },
  familias: { icon: Baby, tone: "from-yellow-200 to-orange-100 text-yellow-800" },
  salud: { icon: Heartbeat, tone: "from-red-200 to-pink-100 text-red-700" },
  servicios: { icon: Wrench, tone: "from-gray-300 to-gray-100 text-gray-700" },
  transporte: { icon: Bus, tone: "from-blue-200 to-sky-100 text-blue-800" },
  parking: { icon: Park, tone: "from-blue-200 to-indigo-100 text-blue-800" },
};

/**
 * Sin foto propia del local: fotografía ilustrativa de la categoría (paella, café, tapas…) atenuada, con el icono
 * de la categoría encima. Se marca como «ilustrativa» para no confundirla con una foto del negocio.
 */
export function CategoryPlaceholder({ category, seed, className, iconClassName = "size-10", sizes = "(max-width: 640px) 80vw, 25vw" }: { category: PlaceCategorySlug; seed?: string; className?: string; iconClassName?: string; sizes?: string }) {
  const { icon: Icon, tone } = STYLE[category] ?? STYLE.turismo;
  const photo = categoryPhoto(category, seed);
  if (photo) {
    return (
      <div className={cn("relative h-full w-full overflow-hidden", className)} aria-hidden>
        <Image src={photo.url} alt="" fill sizes={sizes} className="object-cover" />
        <div className="absolute inset-0 bg-gradient-to-t from-black/45 via-black/10 to-black/0" />
        <span className="absolute right-1.5 bottom-1 rounded bg-black/35 px-1 text-[9px] text-white/80">ilustrativa</span>
        <span className="absolute bottom-2 left-2 inline-flex size-8 items-center justify-center rounded-lg bg-white/90 text-foreground shadow"><Icon className="size-4" weight="duotone" /></span>
      </div>
    );
  }
  return (
    <div className={cn("flex h-full w-full items-center justify-center bg-gradient-to-br", tone, className)} aria-hidden>
      <Icon className={cn(iconClassName, "opacity-80")} weight="duotone" />
    </div>
  );
}
