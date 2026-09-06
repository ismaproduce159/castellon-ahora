import { LegalPage } from "@/components/seo/legal-page";
import { APP_NAME } from "@/lib/config";
import { buildMetadata } from "@/lib/seo/metadata";

export const metadata = buildMetadata({ title: "Política de cookies", description: `Cookies que utiliza ${APP_NAME} y cómo gestionarlas.`, path: "/cookies" });

export default function CookiesPage() {
  return (
    <LegalPage title="Política de cookies">
      <h2>Cookies técnicas (siempre activas)</h2>
      <ul>
        <li><code>lang</code>: idioma preferido de la interfaz (1 año).</li>
        <li><code>ca_sid</code>: identificador anónimo de sesión para promociones (1 año).</li>
        <li><code>ca_consent</code>: tu elección sobre cookies (180 días).</li>
        <li>Cookies de sesión de Supabase Auth solo si inicias sesión.</li>
      </ul>
      <h2>Almacenamiento local</h2>
      <p>Guardamos en tu navegador (localStorage) tus favoritos y preferencias. No se envían a nuestros servidores.</p>
      <h2>Analítica</h2>
      <p>Solo con tu consentimiento registramos eventos de uso agregados y anónimos (búsquedas, vistas de fichas, clics en contacto) para mejorar el servicio y ofrecer estadísticas a los negocios. Puedes cambiar tu elección borrando las cookies del sitio.</p>
    </LegalPage>
  );
}
