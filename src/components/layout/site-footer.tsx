import Link from "next/link";
import { LocaleSwitcher } from "@/components/common/locale-switcher";
import { Logo } from "@/components/common/logo";
import type { Dictionary } from "@/i18n/dictionaries";
import type { Locale } from "@/lib/schemas/common";
import { APP_NAME } from "@/lib/config";

export function SiteFooter({ dict, locale }: { dict: Dictionary; locale: Locale }) {
  const year = new Date().getFullYear();
  const cols = [
    { title: "Descubrir", links: [["/eventos", dict.nav.events], ["/lugares", dict.nav.places], ["/restaurantes", dict.nav.restaurants], ["/playas", dict.nav.beaches], ["/mapa", dict.nav.map], ["/noticias", dict.nav.news], ["/guias", "Guías"]] },
    { title: "Servicios", links: [["/transporte", dict.nav.transport], ["/tiempo", dict.nav.weather], ["/promociones", dict.nav.promotions], ["/alquileres", dict.nav.rentals], ["/publicar-alquiler", dict.nav.publish], ["/negocios", "Para negocios"], ["/cuenta", "Mi cuenta"]] },
    { title: dict.footer.legal, links: [["/acerca-de", dict.nav.about], ["/contacto", dict.nav.contact], ["/privacidad", dict.footer.privacy], ["/cookies", dict.footer.cookies], ["/terminos", dict.footer.terms], ["/acerca-de#fuentes", dict.footer.sources]] },
  ];
  return (
    <footer className="mt-12 border-t border-border bg-card pb-24 lg:pb-8">
      <div className="container-app grid gap-8 py-10 sm:grid-cols-2 lg:grid-cols-4">
        <div>
          <Logo />
          <p className="mt-3 max-w-xs text-sm text-muted-foreground">{dict.footer.tagline}</p>
          <p className="mt-3 text-xs text-muted-foreground">Datos oficiales: Ayuntamiento de Castelló, Castelló Turismo, Generalitat Valenciana, AEMET, TUCS, Renfe. Mapas © OpenStreetMap contributors.</p>
        </div>
        {cols.map((c) => (
          <div key={c.title}>
            <h3 className="text-sm font-semibold">{c.title}</h3>
            <ul className="mt-3 space-y-2 text-sm text-muted-foreground">
              {c.links.map(([href, label]) => (
                <li key={href}>
                  <Link href={href} className="hover:text-foreground hover:underline">
                    {label}
                  </Link>
                </li>
              ))}
            </ul>
          </div>
        ))}
      </div>
      <div className="container-app flex flex-col gap-2 border-t border-border pt-6 text-xs text-muted-foreground sm:flex-row sm:items-center sm:justify-between">
        <p>
          © {year} {APP_NAME}. {dict.footer.madeIn}.
        </p>
        <p className="max-w-xl">La plataforma actúa como intermediario/publicador: los anunciantes son responsables de la información publicada.</p>
        <LocaleSwitcher current={locale} />
      </div>
    </footer>
  );
}
