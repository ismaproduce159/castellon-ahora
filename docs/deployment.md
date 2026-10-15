# Despliegue

## Vercel (recomendado) + Supabase

1. `vercel link` y añade las variables de `.env.example` en el proyecto (Production/Preview). `CRON_SECRET` es obligatorio para los crons de `vercel.json`.
2. `vercel --prod`. Dominio propio: añade el dominio en Vercel y ajusta `NEXT_PUBLIC_APP_URL`.
3. Supabase: ejecuta las migraciones, `npm run db:seed`, configura Auth (magic link) con la URL del sitio en «Redirect URLs», y verifica que existe el bucket `rental-images`.
4. Primera carga: `npm run sync:all` en local con `SUPABASE_SERVICE_ROLE_KEY` o `curl -X POST -H "Authorization: Bearer $CRON_SECRET" https://tu-dominio/api/admin/sync/all`.

`vercel.json` fija la región de las funciones en `lhr1` (Londres), la misma zona que el proyecto Supabase (eu-west-2): sin esto Vercel ejecutaba en `iad1` y cada consulta a la base de datos tardaba más de un segundo.

Los datos de demostración (`is_demo`) no se muestran nunca en producción (listados, fichas, sitemap, mapa, búsqueda); `SHOW_DEMO_DATA=1` los fuerza en una preview y el panel de administración sigue viéndolos para borrarlos (`src/lib/data/demo.ts`).

Los crons (`vercel.json`) son **diarios** (límite del plan Hobby de Vercel). Además, en modo base de datos la app relanza en segundo plano la sincronización de eventos, noticias y avisos cuando detecta datos caducados al servir una petición (`ensureFreshDb`), y el tiempo se refresca bajo demanda. En plan Pro se pueden acortar los crons (turismo 2 h, noticias 1 h, avisos y tiempo 30 min).

## Cualquier servidor Node

`npm run build && npm start` (Node ≥ 20.9). Programa `npm run sync -- <grupo>` con cron del sistema. Las imágenes de alquileres requieren Supabase Storage en producción.

## PWA

`manifest.webmanifest` e iconos generados (`npm run icons`); el service worker se registra en producción (en desarrollo con `NEXT_PUBLIC_PWA_DEV=1`). Al cambiar la estrategia de caché, sube `VERSION` en `public/sw.js`.

## Monitorización

- `GET /api/health` resume estado, base de datos y frescura de fuentes (ver docs/api.md). Configura un monitor externo gratuito (UptimeRobot o Better Stack) contra `https://castellon-ahora.vercel.app/api/health` cada 5 min con alerta por HTTP ≠ 200 y por palabra clave `"status":"ok"` ausente.
- El panel `/admin/fuentes` muestra el detalle (ejecuciones, errores) y permite relanzar cada fuente.

## Comprobaciones

`npm run lint && npm run typecheck && npm test && npm run build`.

## Supabase local (desarrollo con base de datos real)

Requiere Docker Desktop. Un solo comando arranca Supabase local, aplica `supabase/migrations/*`, escribe `.env.local`, carga el seed (con demo) y sincroniza las fuentes:

```bash
npm run db:local
```

Studio en http://localhost:54323; los emails de acceso (enlace mágico) se ven en http://localhost:54324. Para un proyecto en la nube: `npx supabase link --project-ref <ref>` y `npm run db:migrate`.

## Estado del proyecto Supabase (2026-09-06)

Proyecto en la nube conectado (región eu-west-2). Migraciones 0001–0004 aplicadas con `npm run db:apply`, seed cargado (23 lugares, 3 playas, 10 zonas, 6 alquileres y 4 promociones **DEMO**), fuentes sincronizadas (`npm run sync:all`) y verificado: login admin por enlace mágico, moderación, favoritos sincronizados y panel de negocio.

Pendiente en el dashboard de Supabase: **Authentication → URL Configuration** → *Site URL* `http://localhost:3000` (o tu dominio) y *Redirect URLs* `http://localhost:3000/**` y `https://tu-dominio/**`, para que los enlaces mágicos vuelvan a `/auth/callback`. Sin ello, el enlace vuelve a la raíz y la app captura la sesión igualmente (`AuthHashHandler`).

Claves nuevas de Supabase: `sb_publishable_…` → `NEXT_PUBLIC_SUPABASE_ANON_KEY`/`NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY`; `sb_secret_…` → `SUPABASE_SERVICE_ROLE_KEY`. Node 20 requiere `ws` para supabase-js (ya incluido); recomendado Node 22+.

## Producción (2026-09-06)

- Proyecto Vercel `castellon-ahora` (cuenta ismael-8215, plan Hobby). Producción: **https://castellon-ahora.vercel.app**. Variables de entorno cargadas en Production y Preview (Supabase, ADMIN_EMAIL, CRON_SECRET, user-agent). `DATABASE_URL` solo en local (migraciones).
- Despliegues: `npx vercel deploy` (preview, protegido por Vercel Authentication; verificar con `npx vercel curl <url>/ruta`) y `npx vercel deploy --prod`.
- Dominio propio: Vercel → Project → Settings → Domains → Add; apuntar DNS (CNAME `cname.vercel-dns.com` o los registros A que indique Vercel) y actualizar `NEXT_PUBLIC_APP_URL` (`npx vercel env rm NEXT_PUBLIC_APP_URL production && printf 'https://tu-dominio' | npx vercel env add NEXT_PUBLIC_APP_URL production`) y las Redirect URLs de Supabase.
- Supabase Auth → URL Configuration: *Site URL* `https://castellon-ahora.vercel.app`, *Redirect URLs* `https://castellon-ahora.vercel.app/**` (y `http://localhost:3000/**`).
