# Guías editoriales (fase 24)

Guías de SEO local en `/guias` y `/guias/[slug]`, definidas en `src/content/guides.ts`.

## Reglas de contenido

- **Cada hecho tiene fuente oficial** citada en `sources` y verificada en la fecha `updated` (se muestra en la página). En la primera tanda: Castelló Turismo (calendario de fiestas, playas, cómo llegar), GTFS de la GVA, datos abiertos de Renfe y OpenStreetMap.
- **Nada sin fuente**: no se publican horarios, precios ni cifras que no aparezcan en la fuente; se enlaza a la web oficial. Ejemplo: no existe mención oficial de playa para perros, así que no se afirma nada al respecto.
- **Bloques dinámicos** (`block`): agenda por categoría, lugares por categoría/distrito, playas, líneas del TRAM y promociones. Se alimentan de los datos que la app ya sincroniza, así que la guía no caduca.
- SEO: metadatos `article`, JSON-LD `Article` (con `citation`), `BreadcrumbList` y `FAQPage`; incluidas en el sitemap, el pie, la portada y la navegación inferior («Explorar»).

## Guías publicadas (2026-09-06)

`fiestas-de-la-magdalena`, `que-hacer-en-castellon-cuando-llueve`, `el-grao-de-castellon`, `como-llegar-y-moverse-en-castellon`, `castellon-con-ninos`.

## Cómo añadir una guía

1. Verificar los hechos en la fuente oficial (la WP REST API de castellonturismo.org, `wp-json/wp/v2/pages?slug=…`, evita el bucle de redirecciones de la web).
2. Añadir el objeto a `GUIDES` con `updated` = fecha de verificación, `sources` y, si procede, `faq`.
3. `npm test` comprueba slugs únicos, fuentes https, longitud de la descripción y categorías válidas de los bloques.

## Revisión

Revisar las guías con fechas concretas (Magdalena) cada año, cuando Castelló Turismo publique el nuevo calendario.
