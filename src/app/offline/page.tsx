import Link from "next/link";
import { WifiSlash as WifiOff } from "@phosphor-icons/react/dist/ssr";
import { FavoritesList } from "@/components/common/favorites-list";

export const metadata = { title: "Sin conexión", robots: { index: false } };

export default function OfflinePage() {
  return (
    <div className="container-app py-12">
      <div className="text-center">
        <WifiOff className="mx-auto size-10 text-muted-foreground" aria-hidden />
        <h1 className="mt-3 text-2xl font-semibold">Sin conexión</h1>
        <p className="mt-1 text-muted-foreground">No podemos actualizar la información ahora mismo. Tus favoritos siguen disponibles.</p>
        <Link href="/" className="mt-4 inline-block rounded-full bg-primary px-4 py-2 text-sm font-semibold text-primary-foreground">Reintentar</Link>
      </div>
      <div className="mt-8">
        <FavoritesList />
      </div>
    </div>
  );
}
