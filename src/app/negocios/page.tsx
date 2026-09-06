import Link from "next/link";
import { SealCheck as BadgeCheck, ChartBar as BarChart3, Megaphone, MagnifyingGlass as Search, Storefront as Store } from "@phosphor-icons/react/dist/ssr";
import { PageHeader } from "@/components/common/section";
import { ClaimForm } from "@/components/business/claim-form";
import { getPlaceBySlug, getPlaces } from "@/lib/data/places";
import { APP_NAME } from "@/lib/config";
import { faqJsonLd, JsonLdScript } from "@/lib/seo/jsonld";
import { buildMetadata } from "@/lib/seo/metadata";

export const metadata = buildMetadata({ title: "Para negocios: reclama tu ficha gratis y publica promociones exclusivas", description: `Restaurantes, bares, comercios e inmobiliarias de Castellón: reclama tu ficha en ${APP_NAME} gratis, publica promociones «exclusivo web» y mide visitas y clics.`, path: "/negocios" });

const STEPS = [
  { n: "1", title: "Busca tu negocio", text: "Casi seguro que ya tiene ficha: la creamos con datos abiertos (OpenStreetMap y fuentes oficiales)." },
  { n: "2", title: "Solicita el control", text: "Nombre, email y teléfono. Comprobamos que la petición viene del negocio, normalmente en menos de 48 horas laborables." },
  { n: "3", title: "Publica tu primera promoción", text: "Entra en tu panel con el email (sin contraseña), corrige la ficha y crea una promoción exclusiva web. La revisamos y la publicamos." },
];

const BENEFITS = [
  [Store, "Ficha verificada", "Descripción, horario, teléfono, web, redes y foto, con la insignia «Verificado»."],
  [Megaphone, "Promociones «exclusivo web»", "Un descuento o un detalle que solo se canjea enseñando la web o el QR. Así sabes qué clientes vienen por nosotros."],
  [BarChart3, "Estadísticas reales", "Visitas a la ficha, clics en llamar, web y «cómo llegar», vistas y canjes de cada promoción."],
  [BadgeCheck, "Sin letra pequeña", "Gratis durante el lanzamiento. Los planes de pago llegarán después y siempre podrás seguir con el plan gratuito."],
] as const;

const FAQ = [
  { question: "¿Cuánto cuesta?", answer: `Nada. Reclamar la ficha, editarla y publicar promociones es gratuito durante el lanzamiento de ${APP_NAME}. Más adelante habrá planes de pago con extras (destacados, más anuncios, publicidad), pero el plan gratuito se mantendrá.` },
  { question: "¿Cómo sabéis que soy el dueño?", answer: "Antes de aprobar la solicitud llamamos al teléfono público del negocio o escribimos a un email de su dominio. Sin verificación no se entrega el control de la ficha." },
  { question: "¿Qué es una promoción «exclusivo web»?", answer: "Una oferta que solo se puede canjear mostrando la web o el QR en el local. Tú decides el descuento, las condiciones, las fechas y el número máximo de canjes. Cada canje genera un código único que puedes comprobar." },
  { question: "¿Necesito contraseña?", answer: "No. Entras con tu email y te enviamos un enlace de acceso de un solo uso. Ábrelo en el mismo navegador desde el que lo pediste." },
  { question: "Mi negocio no aparece, ¿qué hago?", answer: "Envía la solicitud igualmente indicando el nombre y la dirección; crearemos la ficha al aprobarla." },
  { question: "¿Podéis borrar mi ficha?", answer: "Sí. Si no quieres aparecer, escríbenos desde la página de contacto y la retiramos." },
];

export default async function BusinessPage({ searchParams }: PageProps<"/negocios">) {
  const sp = await searchParams;
  const place = typeof sp.place === "string" ? sp.place : "";
  const q = typeof sp.q === "string" ? sp.q.trim().slice(0, 60) : "";
  const [linked, matches] = await Promise.all([place ? getPlaceBySlug(place) : null, q.length >= 2 ? getPlaces({ q, limit: 8 }) : Promise.resolve([])]);
  return (
    <>
      <JsonLdScript data={faqJsonLd(FAQ)} />
      <PageHeader eyebrow="Negocios locales" title="Tu negocio, en la guía que usan los de aquí" subtitle={`${APP_NAME} reúne la agenda oficial, las playas, el transporte y dónde comer en Castelló. Reclama tu ficha gratis y publica promociones que solo se canjean enseñando la web.`}>
        <div className="flex flex-wrap gap-2">
          <a href="#buscar" className="inline-flex h-11 items-center rounded-full bg-primary px-5 text-sm font-semibold text-primary-foreground">Reclamar mi ficha gratis</a>
          <Link href="/business-dashboard" className="inline-flex h-11 items-center rounded-full border border-border px-5 text-sm font-semibold hover:bg-muted">Ya tengo cuenta</Link>
        </div>
      </PageHeader>
      <div className="container-app space-y-10">
        <section aria-labelledby="como-funciona">
          <h2 id="como-funciona" className="text-xl font-semibold">Cómo funciona</h2>
          <ol className="mt-3 grid gap-3 sm:grid-cols-3">
            {STEPS.map((s) => (
              <li key={s.n} className="rounded-2xl bg-card p-4 ring-1 ring-foreground/[0.07] shadow-sm">
                <span className="inline-flex size-8 items-center justify-center rounded-full bg-sea text-sm font-bold text-white">{s.n}</span>
                <h3 className="mt-2 font-semibold">{s.title}</h3>
                <p className="text-sm text-muted-foreground">{s.text}</p>
              </li>
            ))}
          </ol>
        </section>

        <section aria-labelledby="ventajas">
          <h2 id="ventajas" className="text-xl font-semibold">Qué obtienes</h2>
          <div className="mt-3 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
            {BENEFITS.map(([Icon, t, d]) => (
              <div key={t} className="rounded-2xl bg-card p-4 ring-1 ring-foreground/[0.07] shadow-sm">
                <Icon className="size-6 text-sun-ink" aria-hidden />
                <h3 className="mt-2 font-semibold">{t}</h3>
                <p className="text-sm text-muted-foreground">{d}</p>
              </div>
            ))}
          </div>
        </section>

        <section id="buscar" className="rounded-3xl bg-card p-6 ring-1 ring-foreground/[0.07] shadow-sm">
          <h2 className="text-xl font-semibold">{linked ? `Solicitar el control de «${linked.name}»` : "Busca tu negocio y solicita el control de la ficha"}</h2>
          {!linked ? (
            <form action="/negocios#buscar" className="mt-3 flex max-w-lg gap-2" role="search">
              <div className="relative flex-1">
                <Search className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground" aria-hidden />
                <input name="q" defaultValue={q} placeholder="Nombre del negocio" aria-label="Nombre del negocio" className="h-11 w-full rounded-full border border-border bg-background pl-9 pr-3 text-sm" />
              </div>
              <button className="h-11 rounded-full bg-primary px-4 text-sm font-semibold text-primary-foreground">Buscar</button>
            </form>
          ) : (
            <p className="mt-1 text-sm text-muted-foreground"><Link href={`/lugares/${linked.slug}`} className="underline">Ver la ficha pública</Link> · <Link href="/negocios#buscar" className="underline">No es mi negocio</Link></p>
          )}
          {q.length >= 2 && !linked ? (
            <ul className="mt-3 divide-y divide-border overflow-hidden rounded-2xl ring-1 ring-foreground/[0.07] shadow-sm">
              {matches.map((m) => (
                <li key={m.id} className="flex items-center justify-between gap-3 px-4 py-2.5 text-sm">
                  <div className="min-w-0"><p className="truncate font-medium">{m.name}</p><p className="truncate text-xs text-muted-foreground">{[m.address, m.district].filter(Boolean).join(" · ")}</p></div>
                  {m.business_id ? <span className="shrink-0 text-xs text-muted-foreground">Ya reclamada</span> : <Link href={`/negocios?place=${m.slug}#buscar`} className="shrink-0 rounded-full bg-primary px-3 py-1 text-xs font-semibold text-primary-foreground">Es mi negocio</Link>}
                </li>
              ))}
              {!matches.length ? <li className="px-4 py-2.5 text-sm text-muted-foreground">No encontramos «{q}». Envía la solicitud igualmente con el nombre y la dirección: crearemos la ficha al aprobarla.</li> : null}
            </ul>
          ) : null}
          <p className="mt-4 text-sm text-muted-foreground">{linked ? "Rellena tus datos de contacto. Comprobamos que la solicitud viene del negocio y te avisamos por email." : "¿Tu negocio no tiene ficha todavía? Rellena el formulario igualmente."}</p>
          <ClaimForm placeSlug={linked?.slug ?? null} placeName={linked?.name ?? null} />
        </section>

        <section aria-labelledby="planes">
          <h2 id="planes" className="text-xl font-semibold">Planes</h2>
          <p className="text-sm text-muted-foreground">Ahora mismo todo es gratis. Publicaremos los precios de los planes de pago antes de activarlos; ninguna función gratuita pasará a ser de pago sin aviso.</p>
          <div className="mt-3 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
            {[
              { name: "Gratis", price: "0 €", note: "disponible ahora", items: ["Ficha verificada y editable", "Hasta 2 promociones activas", "Hasta 3 anuncios de alquiler", "Estadísticas básicas"] },
              { name: "Pro", price: "Próximamente", note: "para restaurantes y comercios", items: ["Promociones ilimitadas", "Fotos ampliadas", "Hasta 15 anuncios", "Estadísticas completas"] },
              { name: "Agencia", price: "Próximamente", note: "para inmobiliarias", items: ["Hasta 100 anuncios", "Perfil de agencia verificada", "Leads centralizados"] },
              { name: "Premium", price: "Próximamente", note: "máxima visibilidad", items: ["Destacado en portada y categoría", "Publicidad geolocalizada", "Soporte dedicado"] },
            ].map((p) => (
              <div key={p.name} className="rounded-2xl bg-card p-4 ring-1 ring-foreground/[0.07] shadow-sm">
                <p className="text-xs font-semibold tracking-widest text-sea uppercase">{p.name}</p>
                <p className="text-2xl font-bold">{p.price}</p>
                <p className="text-xs text-muted-foreground">{p.note}</p>
                <ul className="mt-2 space-y-1 text-sm text-muted-foreground">{p.items.map((i) => <li key={i}>• {i}</li>)}</ul>
              </div>
            ))}
          </div>
        </section>

        <section aria-labelledby="faq">
          <h2 id="faq" className="text-xl font-semibold">Preguntas frecuentes</h2>
          <div className="mt-3 divide-y divide-border rounded-2xl bg-card ring-1 ring-foreground/[0.07] shadow-sm">
            {FAQ.map((f) => (
              <details key={f.question} className="group px-4 py-3">
                <summary className="cursor-pointer list-none font-medium">{f.question}</summary>
                <p className="mt-1.5 text-sm text-muted-foreground">{f.answer}</p>
              </details>
            ))}
          </div>
        </section>
      </div>
    </>
  );
}
