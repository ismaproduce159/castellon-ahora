import Link from "next/link";
import { headers } from "next/headers";
import { MagicLinkLogin } from "@/components/account/magic-link-login";
import { PageHeader } from "@/components/common/section";
import { getBillingProvider, PLAN_LIMITS } from "@/lib/billing";
import { isSupabaseConfigured } from "@/lib/config";
import { getBusinessPlaces, getBusinessPromotions, getBusinessStats, getOwnedBusinesses } from "@/lib/data/business-owner";
import { listLeads } from "@/lib/data/leads";
import { listRentalsAdmin } from "@/lib/data/rentals";
import { DISCOUNT_TYPES, describeDiscount } from "@/lib/schemas";
import { getCurrentUser } from "@/lib/supabase/server";
import { nativePlatformFromUserAgent } from "@/lib/native";
import { buildMetadata } from "@/lib/seo/metadata";
import { createOwnPromotionAction, updateOwnPlaceAction } from "./actions";

export const metadata = buildMetadata({ title: "Panel de negocio", description: "Gestiona tu ficha, promociones y estadísticas.", path: "/business-dashboard", noIndex: true });

export default async function BusinessDashboardPage({ searchParams }: PageProps<"/business-dashboard">) {
  const sp = await searchParams;
  // App Store (3.1.1): dentro de la app de iOS no se ofrecen pagos externos; la gestión del plan se hace en la web
  const inIosApp = nativePlatformFromUserAgent((await headers()).get("user-agent")) === "ios";
  if (!isSupabaseConfigured()) {
    return (
      <>
        <PageHeader eyebrow="Negocios" title="Panel de negocio" />
        <div className="container-app"><p className="rounded-2xl bg-muted p-4 text-sm">El panel de negocio requiere Supabase Auth. Configura las variables de entorno para activarlo.</p></div>
      </>
    );
  }
  const user = await getCurrentUser();
  if (!user) {
    return (
      <>
        <PageHeader eyebrow="Negocios" title="Panel de negocio" subtitle="Accede con el email con el que reclamaste tu ficha." />
        <div className="container-app max-w-sm"><MagicLinkLogin next="/business-dashboard" /></div>
      </>
    );
  }
  const businesses = await getOwnedBusinesses(user.id, user.email);
  const ids = businesses.map((b) => b.id);
  const [places, promotions, ownRentals] = await Promise.all([getBusinessPlaces(ids), getBusinessPromotions(ids), listRentalsAdmin()]);
  const myRentals = ownRentals.filter((r) => r.owner_user_id === user.id);
  const allLeads = myRentals.length ? await listLeads() : [];
  const leads = allLeads.filter((l) => myRentals.some((r) => r.id === l.rental_listing_id));
  const stats = await getBusinessStats(places, promotions);
  const billing = getBillingProvider();
  const input = "mt-1 h-9 w-full rounded-lg border border-border bg-card px-2 text-sm";
  return (
    <>
      <PageHeader eyebrow="Negocios" title="Panel de negocio" subtitle={`Sesión: ${user.email}`} />
      <div className="container-app space-y-8">
        {sp.checkout === "ok" ? <p className="rounded-xl bg-pine/10 p-3 text-sm text-pine">Pago recibido. Aplicaremos el cambio en cuanto confirme el proveedor.</p> : null}
        {!businesses.length ? (
          <p className="rounded-2xl bg-muted p-4 text-sm">Todavía no tienes ningún negocio aprobado con esta cuenta. <Link href="/negocios" className="underline">Reclama tu ficha</Link> con el mismo email; cuando esté aprobada aparecerá aquí.</p>
        ) : null}
        {businesses.map((b) => {
          const bPlaces = places.filter((p) => p.business_id === b.id);
          const bPromos = promotions.filter((p) => p.business_id === b.id);
          const limits = PLAN_LIMITS[b.plan];
          return (
            <section key={b.id} className="space-y-4 rounded-3xl bg-card p-5 ring-1 ring-foreground/[0.07] shadow-sm">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div><h2 className="text-xl font-semibold">{b.name}</h2><p className="text-xs text-muted-foreground">Plan {b.plan} · {limits.promotions} promociones · {limits.rentals} anuncios{b.plan_expires_at ? ` · vence ${b.plan_expires_at.slice(0, 10)}` : ""}</p></div>
                {inIosApp ? <span className="rounded-full bg-muted px-3 py-1 text-xs">Plan gestionado en la web</span> : billing.enabled ? <form action="/api/billing/checkout" method="post" className="text-xs"><span className="text-muted-foreground">Mejora tu plan desde la API de pagos (activada).</span></form> : <span className="rounded-full bg-muted px-3 py-1 text-xs">Pagos: próximamente</span>}
              </div>
              {!bPromos.length ? (
                <div className="rounded-2xl bg-sea/5 p-4 text-sm ring-1 ring-sea/20">
                  <p className="font-semibold">Primeros pasos (5 minutos)</p>
                  <ol className="mt-1 list-decimal space-y-0.5 pl-5 text-muted-foreground">
                    <li>Abre tu ficha (abajo) y revisa teléfono, web, horario y una foto.</li>
                    <li>Crea tu primera promoción exclusiva web: un porcentaje, un detalle gratis o un precio especial, con fechas y condiciones claras.</li>
                    <li>La revisamos y la publicamos con la etiqueta «EXCLUSIVO WEB». Los clientes la canjean enseñando la web o el QR; aquí verás vistas y canjes.</li>
                  </ol>
                </div>
              ) : null}
              {bPlaces.map((p) => (
                <details key={p.id} className="rounded-2xl border border-border p-4">
                  <summary className="cursor-pointer font-medium">Ficha: {p.name} <span className="text-xs text-muted-foreground">· {stats[p.id]?.views ?? 0} visitas · tel {stats[p.id]?.clicks.phone_click ?? 0} · web {stats[p.id]?.clicks.website_click ?? 0} · cómo llegar {stats[p.id]?.clicks.directions_click ?? 0}</span></summary>
                  <form action={updateOwnPlaceAction} className="mt-3 grid gap-3 sm:grid-cols-2">
                    <input type="hidden" name="place_id" value={p.id} />
                    <label className="text-sm sm:col-span-2">Descripción<textarea name="description" rows={3} defaultValue={p.description ?? ""} className="mt-1 w-full rounded-lg border border-border bg-card px-2 py-1 text-sm" /></label>
                    <label className="text-sm">Teléfono<input name="phone" defaultValue={p.phone ?? ""} className={input} /></label>
                    <label className="text-sm">Web<input name="website" defaultValue={p.website ?? ""} className={input} /></label>
                    <label className="text-sm">Instagram<input name="instagram" defaultValue={p.instagram ?? ""} className={input} /></label>
                    <label className="text-sm">Facebook<input name="facebook" defaultValue={p.facebook ?? ""} className={input} /></label>
                    <label className="text-sm">Imagen URL<input name="image_url" defaultValue={p.image_url ?? ""} className={input} /></label>
                    <label className="text-sm">Rango de precio<select name="price_range" defaultValue={p.price_range ?? ""} className={input}><option value="">—</option><option>€</option><option>€€</option><option>€€€</option><option>€€€€</option></select></label>
                    <label className="text-sm sm:col-span-2">Horario (una línea por día: <code>lun-vie: 09:00-14:00, 17:00-20:00</code>)<textarea name="opening_hours" rows={3} defaultValue={p.opening_hours ? Object.entries(p.opening_hours).map(([k, v]) => `${k}: ${v}`).join("\n") : ""} className="mt-1 w-full rounded-lg border border-border bg-card px-2 py-1 text-sm" /></label>
                    <div className="sm:col-span-2"><button className="btn btn-primary btn-sm">Guardar ficha</button> <Link href={`/lugares/${p.slug}`} className="ml-2 text-sm underline">Ver ficha pública</Link></div>
                  </form>
                </details>
              ))}
              <div>
                <h3 className="font-semibold">Promociones ({bPromos.length})</h3>
                <ul className="mt-2 space-y-1 text-sm">{bPromos.map((p) => <li key={p.id} className="rounded-lg bg-muted/60 px-3 py-1.5">{describeDiscount(p)} · <span className="text-xs">{p.status} · {stats[p.id]?.views ?? 0} vistas · {p.current_redemptions} canjes</span></li>)}</ul>
                <details className="mt-3 rounded-2xl border border-border p-4">
                  <summary className="cursor-pointer font-medium">Nueva promoción exclusiva web (se revisa antes de publicarse)</summary>
                  <form action={createOwnPromotionAction} className="mt-3 grid gap-3 sm:grid-cols-2">
                    <input type="hidden" name="business_id" value={b.id} />
                    <label className="text-sm">Título *<input name="title" required className={input} /></label>
                    <label className="text-sm">Titular corto<input name="headline" placeholder="10 % en tu cena" className={input} /></label>
                    <label className="text-sm">Tipo<select name="discount_type" defaultValue="PERCENTAGE" className={input}>{DISCOUNT_TYPES.map((d) => <option key={d}>{d}</option>)}</select></label>
                    <label className="text-sm">Valor<input name="discount_value" type="number" step="0.01" className={input} /></label>
                    <label className="text-sm">Código<input name="promo_code" className={input} /></label>
                    <label className="text-sm">Ficha<select name="place_id" defaultValue={bPlaces[0]?.id ?? ""} className={input}><option value="">—</option>{bPlaces.map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}</select></label>
                    <label className="text-sm">Inicio<input name="start_at" type="datetime-local" className={input} /></label>
                    <label className="text-sm">Fin<input name="end_at" type="datetime-local" className={input} /></label>
                    <label className="text-sm">Máx. canjes<input name="maximum_redemptions" type="number" className={input} /></label>
                    <label className="text-sm sm:col-span-2">Condiciones<textarea name="conditions" rows={2} className="mt-1 w-full rounded-lg border border-border bg-card px-2 py-1 text-sm" /></label>
                    <label className="text-sm sm:col-span-2">Descripción<textarea name="description" rows={2} className="mt-1 w-full rounded-lg border border-border bg-card px-2 py-1 text-sm" /></label>
                    <div className="sm:col-span-2"><button className="btn btn-primary btn-sm">Enviar a revisión</button></div>
                  </form>
                </details>
              </div>
              <div>
                <h3 className="font-semibold">Leads de alquileres</h3>
                {leads.length ? <ul className="mt-2 space-y-1 text-sm">{leads.map((l) => <li key={l.id} className="rounded-lg bg-muted/60 px-3 py-1.5">{l.name} · {l.email ?? l.phone ?? ""} · {myRentals.find((r) => r.id === l.rental_listing_id)?.title ?? ""} · <span className="text-xs">{l.status}</span></li>)}</ul> : <p className="text-xs text-muted-foreground">{myRentals.length ? "Aún no hay solicitudes para tus anuncios." : "Publica anuncios con esta cuenta (/publicar-alquiler con sesión iniciada) para recibir aquí sus solicitudes."}</p>}
              </div>
            </section>
          );
        })}
      </div>
    </>
  );
}
