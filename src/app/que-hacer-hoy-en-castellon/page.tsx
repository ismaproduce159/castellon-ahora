import { EmptyState } from "@/components/common/empty-state";
import { EventCard } from "@/components/cards/event-card";
import { CardGrid, SeoLanding } from "@/components/seo/landing";
import { getTodayEvents } from "@/lib/data/events";
import { buildMetadata } from "@/lib/seo/metadata";

export async function generateMetadata() {
  const events = await getTodayEvents(60).catch(() => []);
  return buildMetadata({ title: "Qué hacer hoy en Castellón", description: "Planes y eventos oficiales para hoy en Castelló de la Plana y el Grau: conciertos, exposiciones, actividades familiares, deporte y planes gratis.", path: "/que-hacer-hoy-en-castellon", noIndex: events.length < 3 });
}

export default async function Page() {
  const events = await getTodayEvents(60).catch(() => []);
  return (
    <SeoLanding eyebrow="Agenda oficial" title="Qué hacer hoy en Castellón" intro="Planes y eventos oficiales para hoy en Castelló de la Plana y el Grau: conciertos, exposiciones, actividades familiares, deporte y planes gratis." path="/que-hacer-hoy-en-castellon" links={[["/eventos", "Toda la agenda"], ["/eventos?free=1", "Planes gratis"], ["/promociones", "Promociones"], ["/restaurantes", "Dónde comer"]]}>
      {events.length ? <CardGrid>{events.map((e) => <EventCard key={e.id} event={e} />)}</CardGrid> : <EmptyState title="Sin eventos en la agenda oficial para estas fechas" />}
    </SeoLanding>
  );
}
