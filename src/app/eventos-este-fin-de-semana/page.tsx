import { EmptyState } from "@/components/common/empty-state";
import { EventCard } from "@/components/cards/event-card";
import { CardGrid, SeoLanding } from "@/components/seo/landing";
import { getWeekendEvents } from "@/lib/data/events";
import { buildMetadata } from "@/lib/seo/metadata";

export async function generateMetadata() {
  const events = await getWeekendEvents(60).catch(() => []);
  return buildMetadata({ title: "Eventos este fin de semana en Castellón", description: "Agenda del fin de semana en Castellón: qué hacer viernes, sábado y domingo según las fuentes oficiales.", path: "/eventos-este-fin-de-semana", noIndex: events.length < 3 });
}

export default async function Page() {
  const events = await getWeekendEvents(60).catch(() => []);
  return (
    <SeoLanding eyebrow="Agenda oficial" title="Eventos este fin de semana en Castellón" intro="Agenda del fin de semana en Castellón: qué hacer viernes, sábado y domingo según las fuentes oficiales." path="/eventos-este-fin-de-semana" links={[["/eventos", "Toda la agenda"], ["/eventos?free=1", "Planes gratis"], ["/promociones", "Promociones"], ["/restaurantes", "Dónde comer"]]}>
      {events.length ? <CardGrid>{events.map((e) => <EventCard key={e.id} event={e} />)}</CardGrid> : <EmptyState title="Sin eventos en la agenda oficial para estas fechas" />}
    </SeoLanding>
  );
}
