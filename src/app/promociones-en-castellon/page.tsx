import { EmptyState } from "@/components/common/empty-state";
import { PromotionCard } from "@/components/cards/promotion-card";
import { CardGrid, SeoLanding } from "@/components/seo/landing";
import { listActivePromotions } from "@/lib/data/promotions";
import { buildMetadata } from "@/lib/seo/metadata";

export async function generateMetadata() {
  const promos = await listActivePromotions({ limit: 60 });
  return buildMetadata({ title: "Promociones y descuentos en Castellón", description: "Ofertas exclusivas web en restaurantes, bares y comercios de Castelló de la Plana y el Grao.", path: "/promociones-en-castellon", noIndex: promos.filter((p) => !p.is_demo).length < 3 });
}

export default async function Page() {
  const promos = await listActivePromotions({ limit: 60 });
  return (
    <SeoLanding eyebrow="Solo en la web" title="Promociones y descuentos en Castellón" intro="Ofertas creadas por negocios locales y aprobadas por la plataforma. Enseña el código o el QR." path="/promociones-en-castellon" links={[["/promociones", "Todas las promociones"], ["/restaurantes", "Restaurantes"], ["/negocios", "Publica tu promoción"]]}>
      {promos.length ? <CardGrid>{promos.map((p) => <PromotionCard key={p.id} promotion={p} />)}</CardGrid> : <EmptyState title="No hay promociones activas" />}
    </SeoLanding>
  );
}
