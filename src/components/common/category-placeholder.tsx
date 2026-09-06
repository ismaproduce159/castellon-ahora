import { Baby, Beer, Bus, Camera, Coffee, Dumbbell, Fish, GlassWater, HeartPulse, Hotel, Landmark, Martini, Music, Palette, ParkingSquare, ShoppingBag, Soup, Trees, Umbrella, UtensilsCrossed, Wrench, type LucideIcon } from "lucide-react";
import type { PlaceCategorySlug } from "@/lib/schemas";
import { cn } from "@/lib/utils";

/** Icono y tono por categoría para fichas sin foto: ningún dato inventado, solo una señal visual de qué es el sitio. */
const STYLE: Record<PlaceCategorySlug, { icon: LucideIcon; tone: string }> = {
  restaurantes: { icon: UtensilsCrossed, tone: "from-orange-200 to-amber-100 text-orange-700" },
  arroces: { icon: Soup, tone: "from-amber-200 to-yellow-100 text-amber-700" },
  tapas: { icon: UtensilsCrossed, tone: "from-rose-200 to-orange-100 text-rose-700" },
  sushi: { icon: Fish, tone: "from-red-200 to-rose-100 text-red-700" },
  cafeterias: { icon: Coffee, tone: "from-stone-300 to-amber-100 text-stone-700" },
  bares: { icon: Beer, tone: "from-yellow-200 to-amber-100 text-yellow-800" },
  "beach-clubs": { icon: GlassWater, tone: "from-cyan-200 to-sky-100 text-cyan-800" },
  pubs: { icon: Martini, tone: "from-violet-200 to-fuchsia-100 text-violet-700" },
  discotecas: { icon: Music, tone: "from-fuchsia-200 to-purple-100 text-fuchsia-700" },
  hoteles: { icon: Hotel, tone: "from-indigo-200 to-blue-100 text-indigo-700" },
  compras: { icon: ShoppingBag, tone: "from-pink-200 to-rose-100 text-pink-700" },
  cultura: { icon: Palette, tone: "from-purple-200 to-indigo-100 text-purple-700" },
  monumentos: { icon: Landmark, tone: "from-stone-300 to-stone-100 text-stone-700" },
  museos: { icon: Landmark, tone: "from-slate-300 to-slate-100 text-slate-700" },
  parques: { icon: Trees, tone: "from-green-200 to-lime-100 text-green-800" },
  playas: { icon: Umbrella, tone: "from-sky-200 to-cyan-100 text-sky-800" },
  turismo: { icon: Camera, tone: "from-teal-200 to-emerald-100 text-teal-800" },
  deporte: { icon: Dumbbell, tone: "from-lime-200 to-green-100 text-lime-800" },
  familias: { icon: Baby, tone: "from-yellow-200 to-orange-100 text-yellow-800" },
  salud: { icon: HeartPulse, tone: "from-red-200 to-pink-100 text-red-700" },
  servicios: { icon: Wrench, tone: "from-gray-300 to-gray-100 text-gray-700" },
  transporte: { icon: Bus, tone: "from-blue-200 to-sky-100 text-blue-800" },
  parking: { icon: ParkingSquare, tone: "from-blue-200 to-indigo-100 text-blue-800" },
};

export function CategoryPlaceholder({ category, className, iconClassName = "size-10" }: { category: PlaceCategorySlug; className?: string; iconClassName?: string }) {
  const { icon: Icon, tone } = STYLE[category] ?? STYLE.turismo;
  return (
    <div className={cn("flex h-full w-full items-center justify-center bg-gradient-to-br", tone, className)} aria-hidden>
      <Icon className={cn(iconClassName, "opacity-80")} />
    </div>
  );
}
