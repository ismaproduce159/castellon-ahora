import { LegalPage } from "@/components/seo/legal-page";
import { APP_NAME } from "@/lib/config";
import { buildMetadata } from "@/lib/seo/metadata";

export const metadata = buildMetadata({ title: "Contacto", description: `Contacta con ${APP_NAME}: negocios, inmobiliarias, corrección de datos y prensa.`, path: "/contacto" });

export default function ContactPage() {
  const email = process.env.NEXT_PUBLIC_CONTACT_EMAIL || "";
  return (
    <LegalPage title="Contacto" subtitle="Negocios, inmobiliarias, corrección de datos y colaboraciones.">
      <h2>Negocios y promociones</h2>
      <p>¿Tienes un restaurante, comercio o servicio en Castellón? Reclama tu ficha y crea promociones exclusivas desde la página <a href="/negocios" className="underline">Para negocios</a>.</p>
      <h2>Propietarios e inmobiliarias</h2>
      <p>Publica anuncios desde <a href="/publicar-alquiler" className="underline">Publicar alquiler</a>. Para planes profesionales, escríbenos.</p>
      <h2>Corrección de datos</h2>
      <p>Si detectas un dato incorrecto (horario, dirección, evento cancelado), indícanos la página y la corrección. Los datos oficiales se actualizan automáticamente desde la fuente; podemos forzar una sincronización.</p>
      <h2>Email</h2>
      <p>{email ? <a href={`mailto:${email}`} className="underline">{email}</a> : <span className="text-muted-foreground">Configura NEXT_PUBLIC_CONTACT_EMAIL para mostrar el email de contacto.</span>}</p>
    </LegalPage>
  );
}
