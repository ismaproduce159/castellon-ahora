import { LegalPage } from "@/components/seo/legal-page";
import { APP_NAME } from "@/lib/config";
import { SOURCE_DEFINITIONS } from "@/lib/sources/registry";
import { buildMetadata } from "@/lib/seo/metadata";

export const metadata = buildMetadata({ title: `Acerca de ${APP_NAME}`, description: `${APP_NAME} es la guía digital independiente de Castelló de la Plana y el Grau: eventos, playas, transporte, tiempo, promociones y alquileres con datos de fuentes oficiales.`, path: "/acerca-de" });

export default function AboutPage() {
  return (
    <LegalPage title={`Acerca de ${APP_NAME}`} subtitle="Una guía local independiente, hecha en Castellón, con datos oficiales y trazables.">
      <p>{APP_NAME} responde a una pregunta sencilla: <strong>¿qué hacemos hoy en Castellón?</strong> Reunimos en un solo sitio la agenda oficial, el tiempo, el transporte, las playas, las noticias municipales, promociones exclusivas de negocios locales y anuncios de alquiler, para residentes, estudiantes, turistas y quien se muda a la ciudad.</p>
      <h2>Principios</h2>
      <ul>
        <li><strong>Nunca inventamos datos.</strong> Cada dato externo conserva su fuente, su URL y la fecha en que se obtuvo.</li>
        <li><strong>Fuentes oficiales primero:</strong> APIs y datos abiertos antes que scraping, y scraping ligero y respetuoso solo cuando no hay alternativa.</li>
        <li><strong>Privacidad:</strong> sin rastreo invasivo; la geolocalización se usa solo en tu dispositivo con tu permiso.</li>
        <li><strong>Transparencia comercial:</strong> el contenido pagado se marca como «Destacado» o «Patrocinado».</li>
      </ul>
      <h2 id="fuentes">Fuentes de datos</h2>
      <ul>
        {SOURCE_DEFINITIONS.map((s) => (
          <li key={s.id}><strong>{s.name}</strong> — {s.owner}. {s.licence ? `Licencia: ${s.licence}. ` : ""}{s.attribution ? `${s.attribution}. ` : ""}<a href={s.url} target="_blank" rel="noopener noreferrer" className="underline">{s.url.startsWith("/") ? "interno" : "web"}</a></li>
        ))}
        <li><strong>Mapas</strong> — © OpenStreetMap contributors (ODbL); teselas de OpenFreeMap.</li>
      </ul>
      <h2>Independencia</h2>
      <p>{APP_NAME} es un proyecto independiente y original. No está vinculado al Ayuntamiento de Castelló ni a ninguna otra guía o aplicación existente; solo utilizamos información pública citando siempre su procedencia.</p>
    </LegalPage>
  );
}
