import { LegalPage } from "@/components/seo/legal-page";
import { APP_NAME } from "@/lib/config";
import { buildMetadata } from "@/lib/seo/metadata";

export const metadata = buildMetadata({ title: "Términos de uso y publicación", description: `Condiciones de uso de ${APP_NAME}, términos de publicación de anuncios, política de anuncios y política antifraude.`, path: "/terminos" });

export default function TermsPage() {
  return (
    <LegalPage title="Términos y condiciones">
      <h2>Uso del servicio</h2>
      <p>{APP_NAME} es una guía informativa. La información procedente de fuentes externas se muestra con su procedencia y puede cambiar; consulta siempre la fuente oficial para horarios, precios y disponibilidad.</p>
      <h2 id="alquileres">Términos de publicación de alquileres</h2>
      <ul>
        <li>Solo puedes anunciar inmuebles sobre los que tengas autorización para hacerlo.</li>
        <li>La información debe ser veraz, actual y completa. Los anuncios se revisan antes de publicarse y pueden rechazarse sin necesidad de justificación.</li>
        <li>Los anuncios expiran a los 60 días salvo renovación. Debes marcar el anuncio como alquilado cuando deje de estar disponible.</li>
        <li>Está prohibido solicitar pagos anticipados fuera de los cauces legales, publicar datos de terceros o contenido discriminatorio.</li>
      </ul>
      <h2>Política de anuncios y contenido patrocinado</h2>
      <p>Los anuncios y fichas destacados o patrocinados se identifican como «Destacado» o «Patrocinado» y no alteran de forma engañosa los resultados orgánicos.</p>
      <h2 id="antifraude">Política antifraude</h2>
      <p>Aplicamos comprobaciones automáticas (duplicados, teléfonos repetidos, precios anómalos, imágenes repetidas) y revisión manual. Cualquier persona puede reportar un anuncio. Los anuncios sospechosos se suspenden.</p>
      <h2 id="verificacion">Qué significa «Verificado»</h2>
      <p>La etiqueta «Verificado», «Anunciante verificado» o «Inmobiliaria verificada» indica únicamente que la plataforma ha realizado determinadas comprobaciones administrativas (identidad del anunciante, datos de contacto, existencia de la inmobiliaria). <strong>No acredita la titularidad del inmueble ni garantiza sus condiciones.</strong></p>
      <h2>Disclaimer</h2>
      <p>La plataforma funciona como intermediario/publicador y no garantiza automáticamente la disponibilidad, titularidad ni condiciones de cada inmueble. Los anunciantes son responsables de la información publicada.</p>
      <h2>Promociones</h2>
      <p>Las promociones las crean los negocios y las aprueba la plataforma. Cada negocio es responsable de aplicar la oferta conforme a sus condiciones. {APP_NAME} no interviene en la transacción.</p>
    </LegalPage>
  );
}
