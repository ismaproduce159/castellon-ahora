import { BarChart3, Megaphone, Star, Store } from "lucide-react";
import { PageHeader } from "@/components/common/section";
import { ClaimForm } from "@/components/business/claim-form";
import { getPlaceBySlug } from "@/lib/data/places";
import { APP_NAME } from "@/lib/config";
import { buildMetadata } from "@/lib/seo/metadata";

export const metadata = buildMetadata({ title: "Para negocios: reclama tu ficha y crea promociones exclusivas", description: `Restaurantes, comercios e inmobiliarias de Castellón: reclama tu perfil en ${APP_NAME}, publica promociones exclusivas web y consulta estadísticas.`, path: "/negocios" });

const PLANS = [
  { name: "FREE", price: "0 €", items: ["Ficha básica verificada", "Hasta 2 promociones activas", "Hasta 3 anuncios de alquiler"] },
  { name: "PRO", price: "Próximamente", items: ["Ficha ampliada con fotos", "Promociones ilimitadas", "Hasta 15 anuncios", "Estadísticas"] },
  { name: "AGENCY", price: "Próximamente", items: ["Hasta 100 anuncios", "Perfil de inmobiliaria verificada", "Leads centralizados"] },
  { name: "PREMIUM", price: "Próximamente", items: ["Destacados y prioridad", "Publicidad geolocalizada", "Soporte dedicado"] },
];

export default async function BusinessPage({ searchParams }: PageProps<"/negocios">) {
  const sp = await searchParams;
  const place = typeof sp.place === "string" ? sp.place : "";
  const linked = place ? await getPlaceBySlug(place) : null;
  return (
    <>
      <PageHeader eyebrow="Negocios locales" title={`${APP_NAME} para negocios`} subtitle="Llega a residentes y visitantes con promociones exclusivas web, ficha verificada y estadísticas." />
      <div className="container-app space-y-8">
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          {[[Store, "Reclama tu ficha", "Edita descripción, horarios, teléfono, web y redes."], [Megaphone, "Promociones exclusivas", "Códigos y QR que solo funcionan mostrando la web."], [Star, "Destaca", "Aparece primero en tu categoría y en la home."], [BarChart3, "Estadísticas", "Visitas, clics en teléfono/WhatsApp, canjes y leads."]].map(([Icon, t, d], i) => {
            const I = Icon as typeof Store;
            return <div key={i} className="rounded-2xl bg-card p-4 ring-1 ring-foreground/10"><I className="size-6 text-sun-ink" aria-hidden /><h2 className="mt-2 font-semibold">{t as string}</h2><p className="text-sm text-muted-foreground">{d as string}</p></div>;
          })}
        </div>
        <section className="rounded-3xl bg-card p-6 ring-1 ring-foreground/10">
          <h2 className="text-xl font-semibold">Solicitar el control de tu ficha</h2>
          <p className="mt-1 text-sm text-muted-foreground">Proceso: solicitud → verificación (llamada o email al negocio) → aprobación. Después podrás editar la ficha y crear promociones desde tu panel.</p>
          <ClaimForm placeSlug={linked?.slug ?? null} placeName={linked?.name ?? null} />
        </section>
        <section>
          <h2 className="text-xl font-semibold">Planes</h2>
          <p className="text-sm text-muted-foreground">Arquitectura preparada; los cobros se activarán más adelante (abstracción BillingProvider).</p>
          <div className="mt-3 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
            {PLANS.map((p) => <div key={p.name} className="rounded-2xl bg-card p-4 ring-1 ring-foreground/10"><p className="text-xs font-semibold tracking-widest text-sea">{p.name}</p><p className="text-2xl font-bold">{p.price}</p><ul className="mt-2 space-y-1 text-sm text-muted-foreground">{p.items.map((i) => <li key={i}>• {i}</li>)}</ul></div>)}
          </div>
        </section>
      </div>
    </>
  );
}
