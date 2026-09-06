import { LegalPage } from "@/components/seo/legal-page";
import { APP_NAME } from "@/lib/config";
import { buildMetadata } from "@/lib/seo/metadata";

export const metadata = buildMetadata({ title: "Política de privacidad", description: `Cómo trata ${APP_NAME} los datos personales conforme al RGPD.`, path: "/privacidad" });

export default function PrivacyPage() {
  return (
    <LegalPage title="Política de privacidad" subtitle="Cumplimiento del Reglamento (UE) 2016/679 (RGPD) y la LOPDGDD.">
      <h2>Responsable</h2>
      <p>El responsable del tratamiento es el titular de {APP_NAME} (datos de contacto en la página de contacto).</p>
      <h2>Qué datos tratamos y para qué</h2>
      <ul>
        <li><strong>Solicitudes de contacto de alquileres:</strong> nombre, email/teléfono y mensaje, para transmitirlos únicamente al anunciante del inmueble. Base: consentimiento y ejecución de medidas precontractuales.</li>
        <li><strong>Publicación de anuncios:</strong> datos de contacto del anunciante para mostrarlos en el anuncio y moderar la publicación. Base: contrato (términos de publicación).</li>
        <li><strong>Promociones:</strong> identificador anónimo de sesión para limitar canjes. No pedimos datos personales.</li>
        <li><strong>Reportes de anuncios:</strong> email opcional para aclaraciones.</li>
        <li><strong>Cuenta (opcional):</strong> email para acceder al panel de negocio o administración (Supabase Auth).</li>
        <li><strong>Analítica:</strong> eventos de uso agregados y anónimos, solo con tu consentimiento de cookies.</li>
      </ul>
      <h2>Geolocalización</h2>
      <p>La función «Cerca de mí» usa la ubicación del dispositivo con tu permiso explícito y solo para calcular distancias. No almacenamos tu ubicación precisa en el servidor.</p>
      <h2>Conservación</h2>
      <p>Las solicitudes se conservan mientras el anuncio esté activo y durante un plazo máximo de 12 meses. Los anuncios expiran automáticamente. Los registros técnicos no contienen direcciones IP en claro.</p>
      <h2>Tus derechos</h2>
      <p>Puedes ejercer los derechos de acceso, rectificación, supresión, oposición, limitación y portabilidad, así como retirar el consentimiento, escribiéndonos. Puedes reclamar ante la Agencia Española de Protección de Datos. Disponemos de un procedimiento administrativo para eliminar por completo cuentas y datos asociados.</p>
      <h2>Destinatarios</h2>
      <p>Proveedores de alojamiento y base de datos (Supabase, Vercel) dentro del EEE o con garantías adecuadas. No vendemos información personal.</p>
    </LegalPage>
  );
}
