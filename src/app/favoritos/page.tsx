import { FavoritesList } from "@/components/common/favorites-list";
import { PageHeader } from "@/components/common/section";
import { buildMetadata } from "@/lib/seo/metadata";

export const metadata = buildMetadata({ title: "Mis favoritos", description: "Lugares, eventos, playas, alquileres y promociones guardados.", path: "/favoritos", noIndex: true });

export default function FavoritesPage() {
  return (
    <>
      <PageHeader title="Mis favoritos" subtitle="Guardados en este dispositivo. Disponibles sin conexión." />
      <div className="container-app">
        <FavoritesList />
      </div>
    </>
  );
}
