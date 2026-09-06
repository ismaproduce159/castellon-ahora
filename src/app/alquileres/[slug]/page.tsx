import Image from "next/image";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Bathtub as Bath, Bed as BedDouble, Buildings as Building2, Check, House as Home, MapPin, ChatCircle as MessageCircle, Phone, Ruler } from "@phosphor-icons/react/dist/ssr";
import { DemoBadge, FeaturedBadge, SponsoredBadge, VerifiedBadge } from "@/components/common/badges";
import { FavoriteButton } from "@/components/common/favorite-button";
import { ShareButton } from "@/components/common/share-button";
import { CardRow, Section } from "@/components/common/section";
import { formatPrice, RentalCard } from "@/components/cards/rental-card";
import { LeadForm } from "@/components/rentals/lead-form";
import { ReportButton } from "@/components/rentals/report-button";
import { TrackedLink } from "@/components/common/tracked-link";
import { MapViewLazy } from "@/components/map/map-view-lazy";
import { track } from "@/lib/data/analytics";
import { getRentalBySlug, getRentalsNearby, incrementRentalViews, listRentals, publicLocation } from "@/lib/data/rentals";
import { PROPERTY_TYPE_LABELS, RENTAL_TYPE_LABELS } from "@/lib/schemas";
import { breadcrumbJsonLd, JsonLdScript, rentalJsonLd } from "@/lib/seo/jsonld";
import { buildMetadata } from "@/lib/seo/metadata";
import { formatDate, timeAgo } from "@/lib/time";

export async function generateMetadata({ params }: PageProps<"/alquileres/[slug]">) {
  const { slug } = await params;
  const r = await getRentalBySlug(slug);
  if (!r) return buildMetadata({ title: "Anuncio no disponible", description: "", path: `/alquileres/${slug}`, noIndex: true });
  return buildMetadata({ title: `${r.title} — ${formatPrice(r.price)}/mes`, description: `${PROPERTY_TYPE_LABELS[r.property_type]} en alquiler en ${r.district ?? r.city}: ${r.bedrooms ?? "-"} hab., ${r.area_m2 ?? "-"} m². ${r.description.slice(0, 120)}`, path: `/alquileres/${r.slug}`, image: r.images[0]?.url, noIndex: r.is_demo });
}

export default async function RentalDetailPage({ params }: PageProps<"/alquileres/[slug]">) {
  const { slug } = await params;
  const raw = await getRentalBySlug(slug);
  if (!raw) notFound();
  const r = publicLocation(raw);
  void incrementRentalViews(r.id);
  void track("rental_view", { entity_type: "rental", entity_id: r.id });
  const [nearby, similar] = await Promise.all([
    r.latitude !== null && r.longitude !== null ? getRentalsNearby({ latitude: r.latitude, longitude: r.longitude }, 1500, 5).then((l) => l.filter((x) => x.id !== r.id).slice(0, 4)) : Promise.resolve([]),
    listRentals({ property_type: r.property_type, limit: 6 }).then((res) => res.items.filter((x) => x.id !== r.id).slice(0, 4)),
  ]);
  const features = [["elevator", "Ascensor"], ["furnished", "Amueblado"], ["pets_allowed", "Admite mascotas"], ["air_conditioning", "Aire acondicionado"], ["heating", "Calefacción"], ["terrace", "Terraza"], ["balcony", "Balcón"], ["parking", "Parking"], ["pool", "Piscina"], ["accessible", "Accesible"]] as const;
  const active = features.filter(([k]) => r[k]);
  const whatsapp = r.whatsapp ?? (r.contact_phone?.startsWith("+") ? r.contact_phone : null);
  const waText = encodeURIComponent(`Hola, he visto tu anuncio "${r.title}" en Castellón Ahora y me gustaría más información.`);
  const cover = r.images.find((i) => i.cover) ?? r.images[0];

  return (
    <article>
      <JsonLdScript data={[rentalJsonLd(r), breadcrumbJsonLd([{ name: "Inicio", href: "/" }, { name: "Alquileres", href: "/alquileres" }, { name: r.title, href: `/alquileres/${r.slug}` }])]} />
      <div className="container-app pt-4 text-xs text-muted-foreground"><Link href="/alquileres" className="hover:underline">Alquileres</Link> / {PROPERTY_TYPE_LABELS[r.property_type]}</div>
      <div className="container-app mt-3 grid gap-6 lg:grid-cols-[1.4fr_1fr]">
        <div className="min-w-0">
          <div className="grid gap-2 sm:grid-cols-[2fr_1fr]">
            <div className="relative aspect-[4/3] overflow-hidden rounded-2xl bg-muted sm:aspect-auto sm:h-full sm:min-h-[360px]">
              {cover ? <Image src={cover.url} alt={r.title} fill priority sizes="(max-width: 1024px) 100vw, 45vw" className="object-cover" /> : <div className="flex h-full min-h-60 items-center justify-center gradient-sand text-sea/50"><Home className="size-16" aria-hidden /></div>}
              <div className="absolute top-3 left-3 flex flex-wrap gap-1.5">{r.is_demo ? <DemoBadge /> : null}{r.sponsored ? <SponsoredBadge /> : r.featured ? <FeaturedBadge /> : null}</div>
            </div>
            {r.images.length > 1 ? (
              <div className="grid grid-cols-3 gap-2 sm:grid-cols-1">
                {r.images.filter((i) => i.id !== cover?.id).slice(0, 3).map((img) => (
                  <div key={img.id} className="relative aspect-[4/3] overflow-hidden rounded-xl bg-muted"><Image src={img.thumbnail_url ?? img.url} alt="" fill sizes="20vw" className="object-cover" /></div>
                ))}
              </div>
            ) : null}
          </div>
          <div className="mt-4 flex flex-wrap items-start justify-between gap-3">
            <div>
              <p className="text-xs font-semibold tracking-widest text-sea uppercase">{PROPERTY_TYPE_LABELS[r.property_type]} · {RENTAL_TYPE_LABELS[r.rental_type]}</p>
              <h1 className="mt-1 text-2xl font-semibold text-balance sm:text-3xl">{r.title}</h1>
              <p className="mt-1 inline-flex items-center gap-1 text-sm text-muted-foreground"><MapPin className="size-4" aria-hidden /> {r.address_public ?? r.district ?? r.zone_slug ?? r.city}{r.district && r.address_public ? ` · ${r.district}` : ""}</p>
            </div>
            <p className="text-3xl font-bold">{formatPrice(r.price, r.currency)}<span className="text-base font-medium text-muted-foreground">/mes</span></p>
          </div>
          <div className="mt-3 flex flex-wrap gap-2">
            {r.verified ? <VerifiedBadge label={r.verification_label === "INMOBILIARIA_VERIFICADA" ? "Inmobiliaria verificada" : r.verification_label === "ANUNCIANTE_VERIFICADO" ? "Anunciante verificado" : "Verificado"} /> : null}
            <FavoriteButton type="rental" id={r.id} slug={r.slug} title={r.title} subtitle={formatPrice(r.price)} image={cover?.url} showLabel />
            <ShareButton title={r.title} text={`${formatPrice(r.price)}/mes`} />
          </div>
          <dl className="mt-5 grid grid-cols-3 gap-2 sm:grid-cols-4">
            {[[BedDouble, "Habitaciones", r.bedrooms], [Bath, "Baños", r.bathrooms], [Ruler, "Superficie", r.area_m2 !== null ? `${r.area_m2} m²` : null], [Building2, "Planta", r.floor]].map(([Icon, label, value], i) => {
              const I = Icon as typeof BedDouble;
              return <div key={i} className="rounded-2xl bg-card p-3 ring-1 ring-foreground/[0.07] shadow-sm"><dt className="inline-flex items-center gap-1 text-xs text-muted-foreground"><I className="size-3.5" aria-hidden /> {label as string}</dt><dd className="text-sm font-semibold">{(value as string | number | null) ?? "—"}</dd></div>;
            })}
          </dl>
          {active.length ? <ul className="mt-4 flex flex-wrap gap-2">{active.map(([k, label]) => <li key={k} className="inline-flex items-center gap-1 rounded-full bg-pine/10 px-3 py-1 text-xs font-medium text-pine"><Check className="size-3.5" aria-hidden /> {label}</li>)}</ul> : null}
          <h2 className="mt-6 text-lg font-semibold">Descripción</h2>
          <p className="mt-2 whitespace-pre-line text-[15px] leading-relaxed">{r.description}</p>
          <dl className="mt-5 grid gap-2 text-sm sm:grid-cols-2">
            <div className="rounded-2xl bg-muted/60 p-3"><dt className="text-xs text-muted-foreground">Disponibilidad</dt><dd className="font-medium">{r.available_from ? `Desde ${formatDate(r.available_from, "es", { day: "numeric", month: "long", year: "numeric" })}` : "Inmediata"}{r.minimum_stay ? ` · estancia mínima ${r.minimum_stay}` : ""}</dd></div>
            <div className="rounded-2xl bg-muted/60 p-3"><dt className="text-xs text-muted-foreground">Fianza y gastos</dt><dd className="font-medium">{r.deposit !== null ? `Fianza ${formatPrice(r.deposit)}` : "Fianza según ley"}{r.fees ? ` · ${r.fees}` : ""}</dd></div>
            <div className="rounded-2xl bg-muted/60 p-3"><dt className="text-xs text-muted-foreground">Publicado</dt><dd className="font-medium">{r.published_at ? `${timeAgo(r.published_at)} (${formatDate(r.published_at)})` : "—"}</dd></div>
            <div className="rounded-2xl bg-muted/60 p-3"><dt className="text-xs text-muted-foreground">Última actualización</dt><dd className="font-medium">{r.updated_at ? timeAgo(r.updated_at) : "—"}</dd></div>
          </dl>
          <div className="mt-4 flex flex-wrap items-center gap-3 text-xs text-muted-foreground">
            <ReportButton listingId={r.id} />
            <span>Ref. {r.id.slice(0, 8)}</span>
          </div>
        </div>
        <aside className="space-y-4 lg:sticky lg:top-20 lg:self-start">
          <div className="rounded-2xl bg-card p-4 ring-1 ring-foreground/[0.07] shadow-sm">
            <p className="text-xs text-muted-foreground">{r.owner_type === "AGENCY" ? "Inmobiliaria" : r.owner_type === "BUSINESS" ? "Empresa" : r.owner_type === "ADMIN" ? "Publicado por la plataforma" : "Particular"}</p>
            <p className="font-semibold">{r.agency_name ?? r.contact_name}</p>
            <div className="mt-3 grid gap-2">
              {whatsapp ? <TrackedLink event="whatsapp_click" entity={{ type: "rental", id: r.id }} href={`https://wa.me/${whatsapp.replace(/\D/g, "")}?text=${waText}`} target="_blank" rel="noopener noreferrer" className="inline-flex h-11 items-center justify-center gap-2 rounded-full bg-[#25D366] text-sm font-semibold text-white"><MessageCircle className="size-4" aria-hidden /> WhatsApp</TrackedLink> : null}
              {r.contact_phone ? <TrackedLink event="phone_click" entity={{ type: "rental", id: r.id }} href={`tel:${r.contact_phone}`} className="inline-flex h-11 items-center justify-center gap-2 rounded-full border border-border text-sm font-semibold hover:bg-muted"><Phone className="size-4" aria-hidden /> Llamar</TrackedLink> : null}
            </div>
            <LeadForm listingId={r.id} />
          </div>
          {r.latitude !== null && r.longitude !== null ? (
            <div>
              <MapViewLazy className="h-56" cluster={false} showUserLocation={false} markers={[{ id: r.id, latitude: r.latitude, longitude: r.longitude, title: r.title, subtitle: "Ubicación aproximada", category: "alquileres" }]} />
              <p className="mt-1 text-[11px] text-muted-foreground">{r.location_precision === "EXACT" ? "Ubicación exacta facilitada por el anunciante." : "Ubicación aproximada para proteger la privacidad."}</p>
            </div>
          ) : null}
        </aside>
      </div>
      {(nearby.length || similar.length) ? (
        <Section title={nearby.length ? "Alquileres cerca" : "Anuncios similares"} href="/alquileres">
          <CardRow>{(nearby.length ? nearby : similar).map((x) => <RentalCard key={x.id} rental={x} distance={"distance_m" in x ? (x as { distance_m: number }).distance_m : undefined} />)}</CardRow>
        </Section>
      ) : null}
    </article>
  );
}
