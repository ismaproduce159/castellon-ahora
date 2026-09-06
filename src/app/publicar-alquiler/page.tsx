import { PageHeader } from "@/components/common/section";
import { RentalWizard } from "@/components/rentals/rental-wizard";
import { getRentalZones } from "@/lib/data/rentals";
import { buildMetadata } from "@/lib/seo/metadata";

export const metadata = buildMetadata({
  title: "Publicar un alquiler en Castellón gratis",
  description: "Publica tu piso, habitación, apartamento o casa en alquiler en Castelló de la Plana. Gratis para particulares, con revisión previa y contacto directo con interesados.",
  path: "/publicar-alquiler",
});

export default async function PublishRentalPage() {
  const zones = await getRentalZones();
  return (
    <>
      <PageHeader eyebrow="Propietarios e inmobiliarias" title="Publica tu alquiler" subtitle="Ocho pasos, sin cuenta. Revisamos cada anuncio antes de publicarlo para mantener la plataforma libre de fraude." />
      <div className="container-app max-w-3xl">
        <RentalWizard zones={zones} />
        <div className="mt-6 grid gap-3 text-sm text-muted-foreground sm:grid-cols-3">
          <div className="rounded-2xl bg-card p-3 ring-1 ring-foreground/[0.07] shadow-sm"><p className="font-semibold text-foreground">Gratis para particulares</p>Publica sin coste. Planes para inmobiliarias próximamente.</div>
          <div className="rounded-2xl bg-card p-3 ring-1 ring-foreground/[0.07] shadow-sm"><p className="font-semibold text-foreground">Contacto directo</p>Los interesados te escriben por WhatsApp, teléfono o formulario.</div>
          <div className="rounded-2xl bg-card p-3 ring-1 ring-foreground/[0.07] shadow-sm"><p className="font-semibold text-foreground">Privacidad</p>Ubicación aproximada por defecto y sin datos innecesarios.</div>
        </div>
      </div>
    </>
  );
}
