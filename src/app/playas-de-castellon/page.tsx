import { BeachCard } from "@/components/cards/beach-card";
import { CardGrid, SeoLanding } from "@/components/seo/landing";
import { getBeaches } from "@/lib/data/beaches";
import { buildMetadata } from "@/lib/seo/metadata";

export const metadata = buildMetadata({ title: "Playas de Castellón: guía completa", description: "Playa del Pinar, Gurugú y Serradal: servicios, accesibilidad, transporte, tiempo y estado del mar en las playas de Castelló de la Plana.", path: "/playas-de-castellon" });

export default async function Page() {
  const beaches = await getBeaches();
  return (
    <SeoLanding eyebrow="Mediterráneo" title="Playas de Castellón" intro="Guía de las playas del municipio de Castelló de la Plana, en el Grau y el litoral norte." path="/playas-de-castellon" links={[["/playas", "Playas con mapa"], ["/tiempo", "El tiempo"], ["/transporte/tram", "Cómo llegar en TRAM"], ["/restaurantes-en-el-grao", "Comer en el Grao"]]}>
      <CardGrid>{beaches.map((b) => <BeachCard key={b.id} beach={b} />)}</CardGrid>
    </SeoLanding>
  );
}
