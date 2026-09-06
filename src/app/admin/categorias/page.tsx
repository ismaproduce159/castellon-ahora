import { requireAdmin } from "@/lib/data/admin-auth";
import { EVENT_CATEGORIES, PLACE_CATEGORIES } from "@/lib/schemas";
import { getRentalZones } from "@/lib/data/rentals";

export default async function AdminCategoriesPage() {
  await requireAdmin();
  const zones = await getRentalZones();
  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-semibold">Categorías y zonas</h1>
      <p className="text-sm text-muted-foreground">Las categorías se definen en código (src/lib/schemas) y en la tabla place_categories / event_categories; las zonas de alquiler en rental_zones. Edítalas en Supabase o mediante migración.</p>
      <section><h2 className="font-semibold">Lugares</h2><ul className="mt-2 flex flex-wrap gap-1 text-xs">{PLACE_CATEGORIES.map((c) => <li key={c.slug} className="rounded-full bg-muted px-2 py-0.5">{c.label} <span className="text-muted-foreground">({c.group})</span></li>)}</ul></section>
      <section><h2 className="font-semibold">Eventos</h2><ul className="mt-2 flex flex-wrap gap-1 text-xs">{EVENT_CATEGORIES.map((c) => <li key={c} className="rounded-full bg-muted px-2 py-0.5">{c}</li>)}</ul></section>
      <section><h2 className="font-semibold">Zonas de alquiler</h2><ul className="mt-2 flex flex-wrap gap-1 text-xs">{zones.map((z) => <li key={z.slug} className="rounded-full bg-muted px-2 py-0.5">{z.name} {z.official ? "✓ oficial" : "(por verificar)"}</li>)}</ul></section>
    </div>
  );
}
