# Adaptadores y sincronización

Cada fuente implementa `SourceAdapter` (`src/lib/sources/types.ts`): `fetch → parse → normalize → validate → save`. `runAdapter()` registra la ejecución (`source_sync_runs`) y los errores (`source_errors`) y **nunca borra contenido existente por un fallo** (solo los feeds GTFS se sustituyen cuando el nuevo es válido; los avisos de transporte desaparecidos de la fuente se retiran por ser efímeros).

Garantías comunes (`src/lib/http.ts`): timeout, reintentos limitados con backoff exponencial, rate limiting por host, User-Agent identificable (`SCRAPER_USER_AGENT`), validación Zod, hash estable para detección de cambios, deduplicación (título + fecha) y registro de errores.

Principios: no inventar APIs/endpoints/datos, no usar mocks como datos reales, no saltar CAPTCHA ni anti-bot, no proxies, no scraping agresivo, respetar robots.txt, no copiar imágenes sin autorización, no ocultar errores («Información temporalmente no disponible»).

## Ejecución

- CLI: `npm run sync -- all|events|tourism|news|transport|gtfs|weather|<source_id>`.
- HTTP: `POST /api/admin/sync/{grupo|source_id}` con `Authorization: Bearer $CRON_SECRET` (o sesión admin). Vercel Cron llama por GET con la misma cabecera.
- Panel: `/admin/fuentes` (estado ONLINE/DEGRADED/OFFLINE, última ejecución, duración, creados/actualizados/errores).
- Modo memoria: `ensureFresh(id, ttl)` sincroniza bajo demanda con backoff de 5 min tras un fallo.

## Frecuencias (vercel.json)

Turismo/agenda 2 h · noticias 1 h · avisos transporte 30 min · tiempo 30 min · GTFS diario. Promociones y alquileres no se sincronizan (contenido propio).

## Tests y fixtures

`tests/` con fixtures reales en `tests/fixtures/` (HTML de evento de Castelló Turismo, listado de noticias, GTFS del TRAM).

## Imágenes de las fuentes

- Las noticias del Ayuntamiento traen la foto oficial del listado (`img` del `three-columns-news__item`). Como el optimizador de imágenes de Vercel no alcanza castello.es y esas URL no tienen extensión ni caché, el adaptador guarda una **copia propia** en Storage (`source-images/news/<sha1(url)>.webp`, ≤ 1600 px) al sincronizar (`Sink.mirrorImage`). La noticia sigue enlazando y citando la fuente. Las filas antiguas se migran en el job diario de imágenes (`/api/admin/sync/images`) y con `npm run sync:images`.
- Eventos de Castelló Turismo: la imagen destacada de la WP REST API se sirve directamente (su host sí es alcanzable); el mismo mecanismo de copia está disponible si hiciera falta.
- **Wikimedia Commons devuelve 429** al optimizador de imágenes (peticiones sin User-Agent identificable). Por eso:
  - Las fotos de **lugares** (Wikidata P18 / Commons) se copian a Storage (`source-images/places/…`) en el job diario de imágenes (`mirrorPlaceImages`) y con `npx tsx scripts/mirror-images.ts`.
  - Las fotos **estáticas** del contenido (categorías `src/content/category-media.ts`, transporte, guías, playas) viven en `public/media/<sha1(url)>.webp` (≤ 1600 px, WebP). `npx tsx scripts/fetch-static-media.ts` descarga las URL de Commons que encuentre en esos ficheros y reescribe `url:` a la ruta local; los créditos (`credit`, `credit_url`) se conservan y se muestran.
- Fichas sin foto propia: `CategoryPlaceholder` muestra la foto ilustrativa de la categoría (paella, café, tapas…) etiquetada «ilustrativa», alternando entre fotos afines según el id del lugar. Nunca se presenta como foto del negocio.

## GTFS: sustitución de feeds

- `transport_feed_versions` guarda una huella del zip (rutas, nº de viajes y horas de paso, calendarios). Si no cambia, la sincronización no reescribe nada (TUCS: 52 000 viajes y ~950 000 horas de paso; la ejecución pasa de 4 min a 4 s).
- Cuando cambia, el borrado va **por lotes de viajes** (300 viajes por DELETE de horas de paso, 1000 por DELETE de viajes): la API REST de Supabase corta cualquier sentencia a los 8 s (`statement_timeout` del rol `authenticator`) y un `set_config` dentro de una función RPC no lo evita (la función `transport_delete_feed` queda como atajo para feeds pequeños).
- Diagnóstico: `npx tsx scripts/db-sql.ts "select feed_id, count(*) from transport_stop_times group by feed_id"`.


## Fuentes bloqueadas desde Vercel

- `castellonturismo.org` devuelve **403** y `castello.es` rechaza la conexión desde las IP del datacenter de Vercel (con cualquier User-Agent; en local funcionan). Mientras el Ayuntamiento no autorice esas IP, esas dos fuentes se sincronizan desde otro entorno: `npm run sync -- tourism` y `npm run sync -- news` en un Mac, o el workflow `.github/workflows/sync-blocked-sources.yml` (cada 2 h) cuando el repositorio esté en GitHub.
- `/api/health`: `last_run` / `last_run_status` es el último intento (el cron de Vercel seguirá fallando) y `last_success` la última carga con datos. Si hay datos recientes aunque el último intento fallara, la fuente aparece como `DEGRADED`, no `OFFLINE`.
