# Scrapers

Los adaptadores viven en `src/lib/sources/` (uno por fuente) y se ejecutan con `npm run sync -- <grupo|source_id>`.
Cada adaptador implementa `fetch → parse → normalize → validate → save` con timeout, reintentos limitados, backoff exponencial,
rate limiting por host, User-Agent identificable, validación Zod, hash de contenido, deduplicación y registro de errores.
Los fixtures para tests están en `tests/fixtures/`.
