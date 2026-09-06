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

