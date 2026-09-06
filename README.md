# Castellón Ahora — Guía digital de Castelló de la Plana

Web app moderna, rápida, responsive, SEO-first e instalable como PWA: eventos oficiales, lugares, restaurantes, playas, transporte (TRAM/autobús/Cercanías), tiempo, noticias municipales, **promociones exclusivas** y **alquileres** de Castelló de la Plana y el Grau. Arquitectura preparada para ampliar a toda la provincia.

El nombre de la app es configurable (`NEXT_PUBLIC_APP_NAME`), por defecto «Castellón Ahora».

## Stack

Next.js 16 (App Router, Server Components, Server Actions, proxy.ts) · TypeScript · React 19 · Tailwind CSS 4 · shadcn/ui · Supabase (PostgreSQL + PostGIS + Auth + Storage + RLS) · MapLibre GL + OpenStreetMap · Cheerio · Zod · Lucide · next/image · Vitest.

## Arranque rápido

```bash
npm install
cp .env.example .env.local   # opcional: sin Supabase funciona en "modo memoria"
npm run dev                  # http://localhost:3000
```

**Sin Supabase configurado** la app funciona en *modo memoria*: los datos oficiales (eventos, noticias, tiempo, avisos de transporte, GTFS) se obtienen bajo demanda de las fuentes reales y se cachean en memoria; los lugares curados y los datos DEMO (marcados `is_demo`/`[DEMO]`) se cargan desde `src/lib/data/seed-demo.ts`; los anuncios/leads creados se guardan en memoria (se pierden al reiniciar). El panel `/admin` es accesible sin autenticación **solo en desarrollo**.

**Con Supabase** (recomendado):

1. Crea un proyecto en Supabase y copia `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_ANON_KEY` y `SUPABASE_SERVICE_ROLE_KEY` a `.env.local`.
2. Ejecuta las migraciones `supabase/migrations/0001_init.sql` y `0002_seed_reference.sql` (SQL Editor o `supabase db push`).
3. `npm run db:seed` (añade `-- --demo` para cargar datos ficticios de desarrollo).
4. `npm run sync:all` para la primera carga de fuentes oficiales (o espera al cron).
5. Añade tu email a `ADMIN_EMAIL` y entra en `/admin/login` (enlace mágico).

## Scripts

| Comando | Descripción |
| --- | --- |
| `npm run dev` / `build` / `start` | Next.js |
| `npm run lint` · `typecheck` · `test` | ESLint · `tsc --noEmit` · Vitest |
| `npm run sync -- <all|events|tourism|news|transport|gtfs|weather|source_id>` | Sincroniza fuentes (Supabase si hay service role; si no, memoria) |
| `npm run sync:gtfs:gva` · `sync:gtfs:urban` | GTFS Generalitat (TRAM + interurbano) · GTFS urbano (requiere `URBAN_GTFS_URL`) |
| `npm run db:seed [-- --demo]` | Carga lugares curados, playas, zonas (+ demo) en Supabase |
| `npm run icons` | Regenera los iconos PWA |

## Variables de entorno

Ver `.env.example`. Nunca expongas `SUPABASE_SERVICE_ROLE_KEY`, `AEMET_API_KEY` ni `CRON_SECRET` en el cliente.

## Documentación

- [docs/architecture.md](docs/architecture.md) — arquitectura, capas y decisiones
- [docs/data-sources.md](docs/data-sources.md) — fuentes oficiales, licencias, estado y frecuencia
- [docs/database.md](docs/database.md) — esquema, RLS, funciones PostGIS
- [docs/scrapers.md](docs/scrapers.md) — adaptadores, principios y cron
- [docs/rentals.md](docs/rentals.md) — alquileres: modelo, privacidad, moderación, antifraude, SEO
- [docs/promotions.md](docs/promotions.md) — promociones exclusivas y canje
- [docs/deployment.md](docs/deployment.md) — despliegue (Vercel + Supabase), cron, dominio, PWA

## Principios

Nunca inventar datos · fuentes oficiales primero · scraping ligero solo como último recurso (robots.txt, rate limit, User-Agent identificable) · procedencia en cada dato (`source_*`, `scraped_at`) · privacidad por defecto · contenido pagado siempre marcado.
