import { EmptyState } from "@/components/common/empty-state";
import { PlaceCard } from "@/components/cards/place-card";
import { CardGrid, SeoLanding } from "@/components/seo/landing";
import { getPlaces } from "@/lib/data/places";
import { buildMetadata } from "@/lib/seo/metadata";

const QUERY = { category: "restaurantes", district: "Grao", limit: 60 } as const;

export async function generateMetadata() {
  const places = await getPlaces(QUERY);
  return buildMetadata({ title: "Restaurantes en el Grao de Castellón", description: "Dónde comer en el Grau de Castelló: restaurantes junto al puerto, el paseo marítimo y las playas.", path: "/restaurantes-en-el-grao", noIndex: places.length < 3 });
}

export default async function Page() {
  const places = await getPlaces(QUERY);
  return (
    <SeoLanding eyebrow="Directorio" title="Restaurantes en el Grao de Castellón" intro="Dónde comer en el Grau de Castelló: restaurantes junto al puerto, el paseo marítimo y las playas." path="/restaurantes-en-el-grao" links={[["/lugares", "Todos los lugares"], ["/mapa", "Ver en el mapa"], ["/promociones", "Promociones"], ["/negocios", "Añade tu negocio"]]}>
      {places.length ? <CardGrid>{places.map((p) => <PlaceCard key={p.id} place={p} />)}</CardGrid> : <EmptyState title="Todavía no hay fichas en esta categoría" description="El directorio crece con negocios verificados." />}
    </SeoLanding>
  );
}
