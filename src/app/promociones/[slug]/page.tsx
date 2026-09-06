import Image from "next/image";
import Link from "next/link";
import { notFound } from "next/navigation";
import { CalendarCheck as CalendarClock, MapPin, Storefront as Store, Tag } from "@phosphor-icons/react/dist/ssr";
import { DemoBadge, SponsoredBadge, WebExclusiveBadge } from "@/components/common/badges";
import { FavoriteButton } from "@/components/common/favorite-button";
import { ShareButton } from "@/components/common/share-button";
import { CardRow, Section } from "@/components/common/section";
import { PromotionCard } from "@/components/cards/promotion-card";
import { MapViewLazy } from "@/components/map/map-view-lazy";
import { PromoClaim } from "@/components/promotions/promo-claim";
import { track } from "@/lib/data/analytics";
import { getPlaceById } from "@/lib/data/places";
import { getPromotionBySlug, listActivePromotions } from "@/lib/data/promotions";
import { APP_NAME } from "@/lib/config";
import { describeDiscount } from "@/lib/schemas";
import { breadcrumbJsonLd, JsonLdScript, promotionJsonLd } from "@/lib/seo/jsonld";
import { buildMetadata } from "@/lib/seo/metadata";
import { formatDate } from "@/lib/time";

export async function generateMetadata({ params }: PageProps<"/promociones/[slug]">) {
  const { slug } = await params;
  const promo = await getPromotionBySlug(slug);
  if (!promo) return buildMetadata({ title: "Promoción no disponible", description: "", path: `/promociones/${slug}`, noIndex: true });
  return buildMetadata({ title: `${describeDiscount(promo)} en ${promo.business_name}`, description: promo.description ?? `Promoción exclusiva de ${APP_NAME}: ${describeDiscount(promo)} en ${promo.business_name}.`, path: `/promociones/${promo.slug}`, image: promo.image_url, noIndex: promo.is_demo });
}

export default async function PromotionDetailPage({ params }: PageProps<"/promociones/[slug]">) {
  const { slug } = await params;
  const promo = await getPromotionBySlug(slug);
  if (!promo) notFound();
  void track("promotion_view", { entity_type: "promotion", entity_id: promo.id, business_id: promo.business_id });
  const [place, others] = await Promise.all([promo.place_id ? getPlaceById(promo.place_id) : null, listActivePromotions({ limit: 9 }).then((l) => l.filter((p) => p.id !== promo.id).slice(0, 8))]);
  const offer = describeDiscount(promo);
  const lat = promo.latitude ?? place?.latitude ?? null;
  const lng = promo.longitude ?? place?.longitude ?? null;
  return (
    <article>
      <JsonLdScript data={[promotionJsonLd(promo), breadcrumbJsonLd([{ name: "Inicio", href: "/" }, { name: "Promociones", href: "/promociones" }, { name: promo.title, href: `/promociones/${promo.slug}` }])]} />
      <div className="container-app pt-4 text-xs text-muted-foreground"><Link href="/promociones" className="hover:underline">Promociones</Link> / {promo.business_name}</div>
      <div className="container-app mt-3 grid gap-6 lg:grid-cols-[1.3fr_1fr]">
        <div className="min-w-0">
          <div className="relative aspect-[16/9] overflow-hidden rounded-2xl bg-muted">
            {promo.image_url ? <Image src={promo.image_url} alt={promo.title} fill priority sizes="(max-width: 1024px) 100vw, 60vw" className="object-cover" /> : <div className="flex h-full flex-col items-center justify-center gradient-sun text-white"><Tag className="size-12" aria-hidden /><p className="mt-2 text-3xl font-bold">{offer}</p></div>}
            <div className="absolute top-3 left-3 flex flex-wrap gap-1.5">{promo.web_exclusive ? <WebExclusiveBadge /> : null}{promo.sponsored ? <SponsoredBadge /> : null}{promo.is_demo ? <DemoBadge /> : null}</div>
          </div>
          <p className="mt-4 inline-flex items-center gap-1.5 text-xs font-semibold tracking-widest text-sun-ink uppercase"><Store className="size-3.5" aria-hidden /> {promo.business_name}</p>
          <h1 className="mt-1 text-2xl font-semibold text-balance sm:text-3xl">{offer}</h1>
          {promo.web_exclusive ? <p className="mt-1 text-sm font-medium text-sea">Promoción exclusiva de {APP_NAME}: solo mostrando esta promoción.</p> : null}
          <div className="mt-3 flex flex-wrap gap-2">
            <FavoriteButton type="promotion" id={promo.id} slug={promo.slug} title={promo.title} subtitle={promo.business_name} image={promo.image_url} showLabel />
            <ShareButton title={`${offer} en ${promo.business_name}`} />
          </div>
          {promo.description ? <p className="mt-5 text-[15px] leading-relaxed">{promo.description}</p> : null}
          <dl className="mt-5 grid gap-3 sm:grid-cols-2">
            <div className="rounded-2xl bg-card p-3 ring-1 ring-foreground/[0.07] shadow-sm"><dt className="inline-flex items-center gap-1 text-xs text-muted-foreground"><CalendarClock className="size-3.5" aria-hidden /> Validez</dt><dd className="text-sm font-medium">{promo.end_at ? `Hasta el ${formatDate(promo.end_at, "es", { day: "numeric", month: "long", year: "numeric" })}` : "Sin fecha de fin publicada"}{promo.maximum_redemptions ? ` · ${Math.max(0, promo.maximum_redemptions - promo.current_redemptions)} canjes disponibles` : ""}</dd></div>
            <div className="rounded-2xl bg-card p-3 ring-1 ring-foreground/[0.07] shadow-sm"><dt className="inline-flex items-center gap-1 text-xs text-muted-foreground"><MapPin className="size-3.5" aria-hidden /> Dónde</dt><dd className="text-sm font-medium">{place ? <Link href={`/lugares/${place.slug}`} className="underline">{place.name}</Link> : promo.business_name}{promo.district ? ` · ${promo.district}` : ""}</dd></div>
          </dl>
          {promo.conditions ? <div className="mt-4 rounded-2xl bg-muted/60 p-4 text-sm"><h2 className="font-semibold">Condiciones</h2><p className="mt-1 whitespace-pre-line text-muted-foreground">{promo.conditions}</p></div> : null}
          {promo.terms ? <p className="mt-3 text-xs text-muted-foreground">{promo.terms}</p> : null}
        </div>
        <aside className="min-w-0 space-y-4">
          <PromoClaim promotionId={promo.id} offer={offer} businessName={promo.business_name} endAt={promo.end_at} conditions={promo.conditions} methods={promo.redemption_methods} redirectUrl={promo.redirect_url} />
          {lat !== null && lng !== null ? <MapViewLazy className="h-52" cluster={false} showUserLocation={false} markers={[{ id: promo.id, latitude: lat, longitude: lng, title: promo.business_name, subtitle: offer, category: "promociones" }]} /> : null}
        </aside>
      </div>
      {others.length ? <Section title="Más promociones" href="/promociones"><CardRow>{others.map((p) => <PromotionCard key={p.id} promotion={p} />)}</CardRow></Section> : null}
    </article>
  );
}
