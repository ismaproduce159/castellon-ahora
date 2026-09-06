import Link from "next/link";
import { SearchBar } from "@/components/common/search-bar";

export default function NotFound() {
  return (
    <div className="container-app max-w-xl py-16 text-center">
      <p className="text-xs font-semibold tracking-widest text-sun-ink uppercase">Error 404</p>
      <h1 className="mt-2 text-3xl font-semibold">Esta página no existe</h1>
      <p className="mt-2 text-muted-foreground">Puede que el evento haya pasado, el anuncio se haya retirado o la dirección esté mal escrita.</p>
      <div className="mt-6"><SearchBar /></div>
      <div className="mt-6 flex flex-wrap justify-center gap-2 text-sm">
        {[["/", "Inicio"], ["/eventos", "Eventos"], ["/alquileres", "Alquileres"], ["/promociones", "Promociones"], ["/mapa", "Mapa"]].map(([href, label]) => (
          <Link key={href} href={href} className="rounded-full bg-muted px-3 py-1.5 hover:bg-muted/70">{label}</Link>
        ))}
      </div>
    </div>
  );
}
