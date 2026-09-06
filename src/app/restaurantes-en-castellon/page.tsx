import { EmptyState } from "@/components/common/empty-state";
import { PlaceCard } from "@/components/cards/place-card";
import { CardGrid, SeoLanding } from "@/components/seo/landing";
import { getPlaces } from "@/lib/data/places";
import { buildMetadata } from "@/lib/seo/metadata";

const QUERY = { category: "restaurantes", limit: 60 } as const;

export async function generateMetadata() {
  const places = await getPlaces(QUERY);
  return buildMetadata({ title: "Restaurantes en Castellón", description: "Los mejores sitios para comer en Castelló de la Plana: restaurantes, arroces, tapas y cafeterías con ficha verificada.", path: "/restaurantes-en-castellon", noIndex: places.length < 3 });
}

export default async function Page() {
  const places = await getPlaces(QUERY);
  return (
    <SeoLanding eyebrow="Directorio" title="Restaurantes en Castellón" intro="Los mejores sitios para comer en Castelló de la Plana: restaurantes, arroces, tapas y cafeterías con ficha verificada." path="/restaurantes-en-castellon" links={[["/lugares", "Todos los lugares"], ["/mapa", "Ver en el mapa"], ["/promociones", "Promociones"], ["/negocios", "Añade tu negocio"]]}>
      {places.length ? <CardGrid>{places.map((p) => <PlaceCard key={p.id} place={p} />)}</CardGrid> : <EmptyState title="Todavía no hay fichas en esta categoría" description="El directorio crece con negocios verificados." />}
    </SeoLanding>
  );
}
