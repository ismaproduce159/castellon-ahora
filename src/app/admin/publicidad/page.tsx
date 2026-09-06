import { requireAdmin } from "@/lib/data/admin-auth";
import { listPromotionsAdmin } from "@/lib/data/promotions";
import { listRentalsAdmin } from "@/lib/data/rentals";
import { getPlaces } from "@/lib/data/places";

export default async function AdminAdsPage() {
  await requireAdmin();
  const [places, rentals, promos] = await Promise.all([getPlaces({ limit: 500, includeHidden: true }), listRentalsAdmin(), listPromotionsAdmin()]);
  const featured = { places: places.filter((p) => p.featured || p.sponsored), rentals: rentals.filter((r) => r.featured || r.sponsored), promos: promos.filter((p) => p.featured || p.sponsored) };
  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-semibold">Publicidad y destacados</h1>
      <p className="text-sm text-muted-foreground">Inventario: negocio destacado, perfil premium, evento destacado, promoción patrocinada/exclusiva, alquiler destacado, inmobiliaria premium, banner, publicidad geolocalizada y por categoría, lead inmobiliario y suscripción profesional. Los cobros se conectarán mediante la abstracción BillingProvider (Stripe). Marca los elementos desde sus secciones.</p>
      {(["places", "rentals", "promos"] as const).map((k) => <section key={k}><h2 className="font-semibold capitalize">{k === "places" ? "Lugares" : k === "rentals" ? "Alquileres" : "Promociones"} destacados/patrocinados ({featured[k].length})</h2><ul className="mt-2 space-y-1 text-sm">{featured[k].map((x) => <li key={x.id} className="rounded-lg bg-card px-3 py-1.5 ring-1 ring-foreground/[0.07] shadow-sm">{"name" in x ? x.name : x.title} {x.sponsored ? "· Patrocinado" : ""} {x.featured ? "· Destacado" : ""}</li>)}</ul></section>)}
    </div>
  );
}
