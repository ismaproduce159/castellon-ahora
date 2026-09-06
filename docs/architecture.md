# Arquitectura

```
src/
  app/                 Rutas (App Router), API interna (/api/*), admin, SEO (sitemap, robots, OG)
  components/          UI (cards, layout, map, rentals, promotions, admin, common)
  lib/
    schemas/           Modelos de dominio (Zod). snake_case = columnas SQL = JSON de la API
    sources/           Adaptadores de fuentes (fetch → parse → normalize → validate → save)
      gtfs/            Parser GTFS (fflate + CSV) y consultas (salidas, paradas cercanas)
      memory-sink.ts   Persistencia en memoria (dev/tests)   supabase-sink.ts  Persistencia real
      run.ts           Orquestador con registro de ejecuciones y errores   registry.ts  Catálogo
    data/              Capa de acceso a datos (modo Supabase o memoria), caché TTL, búsqueda, sync
    supabase/          Clientes (server con cookies, browser, admin service-role)
    seo/               JSON-LD y metadata     i18n/  Diccionarios es/va/en
  proxy.ts             Refresco de sesión Supabase y protección de /admin
supabase/migrations/   SQL (PostGIS, pg_trgm, RLS, funciones)
scripts/               CLI: sync, seed, iconos
tests/                 Vitest + fixtures reales
```

## Decisiones

- **Desacoplamiento**: la UI nunca toca HTML externo; solo consume tipos de dominio devueltos por la capa `data/`. Los adaptadores son intercambiables.
- **Dos modos de datos**: `isDbMode()` (service role de Supabase) usa la base de datos; si no, `MemoryStore` + `ensureFresh()` sincroniza bajo demanda con TTL. Mismo código de adaptadores en ambos.
- **Tipos de dominio en snake_case**: una sola forma DB → servidor → API → futura app móvil (Flutter/React Native) sin mapeos.
- **Renderizado**: páginas dinámicas (SSR) con streaming por secciones (`Suspense`) y caché TTL en proceso (`memo`); API con `Cache-Control` s-maxage para CDN. No se ha activado `cacheComponents` para no bloquear el MVP; se puede migrar sección a sección con `'use cache'`.
- **Tiempo local**: `getTodayInCastellon()` (Europe/Madrid) es la única fuente de verdad para hoy/mañana/fin de semana; fechas civiles `YYYY-MM-DD`.
- **Geo**: PostGIS en Supabase (`places_within_radius`, `rentals_within_radius`, `events_near`, `stops_near`) y Haversine en memoria.
- **i18n**: diccionarios es/va/en para la interfaz, idioma por cookie `lang`; el contenido externo conserva su idioma. (Rutas localizadas no incluidas en el MVP.)
- **PWA**: `manifest.ts` + `public/sw.js` (shell offline, cache-first para estáticos, network-first para páginas; nunca cachea tiempo/transporte/promociones).
- **Seguridad**: secretos solo en servidor; RLS; honeypot + rate limit en formularios; sanitización de HTML externo (`htmlToText`); cabeceras de seguridad; `/admin` protegido por Supabase Auth (bypass solo en desarrollo sin Supabase).
- **Monetización preparada**: campos `featured`/`sponsored`/`verified`, tabla `featured_content`, planes en `businesses.plan`, abstracción `BillingProvider` pendiente de Stripe.
- **Observabilidad**: logging estructurado (`lib/logger`) con redacción de secretos; `source_sync_runs` y `source_errors`; Sentry opcional (`SENTRY_DSN`).

## Servicios transversales (fase 2)

- `lib/notifications`: `NotificationProvider` (Resend con `RESEND_API_KEY`; si no, `LogProvider`). `notifyLeadToAdvertiser()` entrega cada lead solo al email del anunciante. Preparado para web push.
- `lib/billing`: `BillingProvider` (`NoopBillingProvider` por defecto; `StripeBillingProvider` con `STRIPE_SECRET_KEY`, checkout pendiente de activar) y `PLAN_LIMITS` FREE/PRO/AGENCY/PREMIUM.
- Analítica de clics: `POST /api/analytics` (beacon desde `TrackedLink`) solo con consentimiento (`ca_consent=all`); eventos `whatsapp_click`, `phone_click`, `directions_click`, `website_click`, `map_click`.
- Alertas de alquiler: `POST /api/rentals/alerts` (tabla `rental_alerts`); envío automático pendiente del proveedor de notificaciones.
- Reclamación de fichas: `POST /api/business/claims` → `/admin/negocios` (verificar/aprobar/rechazar). Al aprobar se crea `businesses`, se vincula `places.business_id` y la ficha queda verificada.

## Cuentas, portal de negocios y pagos (fase 3)

- `/cuenta`: acceso por enlace mágico; con sesión, `FavoritesSync` fusiona favoritos locales ↔ `user_favorites` (RLS propia; `mergeFavorites` es pura y testeada).
- `/business-dashboard`: negocios con `owner_user_id` = usuario (creados al aprobar una reclamación): edición limitada de la ficha (`updateOwnedPlace`, nunca categoría/destacado/verificación), alta de promociones en **PENDING** con límite por plan, estadísticas por entidad (`business_analytics`).
- Pagos: `POST /api/billing/checkout` (solo negocios propios; 503 si no hay proveedor) y `POST /api/billing/webhook` (firma HMAC verificada sin SDK, idempotente por `billing_events.id`; aplica plan/destacado). Precios por `STRIPE_PRICE_<PRODUCTO|PLAN>`.

## Móvil

- La cabecera sticky integra un buscador compacto en pantallas < lg (`HeaderSearch`), que se oculta mientras el buscador grande de la portada (`data-hero-search`) está a la vista (IntersectionObserver), en `/buscar` y en `/admin`. En escritorio se mantiene la navegación completa.
- Navegación inferior fija (`BottomNav`) con cinco destinos; el `main` reserva `pb-20` para no taparla.

## Rendimiento medido (Lighthouse móvil, producción, 2026-09-06)

| Página | Rendimiento | Accesibilidad | Buenas prácticas | SEO |
| --- | --- | --- | --- | --- |
| / | 91 | 100 | 100 | 100 |
| /eventos | 98 | 100 | 100 | 100 |
| /restaurantes | 99 | 100 | 100 | 100 |

Correcciones aplicadas: imagen de la primera tarjeta con `priority` (LCP), placeholder del botón «Cerca de mí» durante la hidratación (CLS 0,17 → 0), token `sun-ink` para texto naranja pequeño (contraste ≥ 4,5:1), `hreflang` del valenciano como `ca-ES-valencia` y `h2` en los listados. La portada se queda en 91 porque la imagen LCP pertenece a la sección de eventos de hoy, que llega por streaming (Suspense) y el navegador la descubre ~2 s después del HTML inicial; es el coste de servir la agenda en tiempo real y se acepta.

## Mapa (fase 27)

- `MapView` (MapLibre, estilo OpenFreeMap «bright», datos OSM): pines con icono por categoría dibujados en canvas a partir de trazados Phosphor incrustados (`marker-icons.generated.ts`, `scripts/gen-map-icons.mjs`), etiquetas con nombre a partir de zoom 14,5, clustering, selección resaltada, `onSelect`/`focus`/`bottomPadding` para la tarjeta, geolocalización con seguimiento.
- `MapExplorer` (/mapa): buscador con autocompletado sobre el mapa (dirección → `/mapa?lat&lng&q` con pin destacado), filtros por categoría, tarjeta inferior estilo Google con foto, «Ver ficha / Próximas salidas», «Cómo llegar» (Google Maps direcciones) y «Qué hay cerca» (/cerca); capa «En directo» con vehículos GTFS-RT (20 s). Incluye todas las paradas (TRAM, urbano, Cercanías) con icono y color por modo.
- Proveedor alternativo `GoogleMapView` (mismo contrato) activo con `NEXT_PUBLIC_GOOGLE_MAPS_API_KEY`: carga la API de Google Maps, pines SVG, polilínea y encaje. **No probado extremo a extremo** hasta disponer de una clave real del propietario.

## Bus urbano en tiempo real vía tucs.es (fases 1–2 del wrapper)

- `src/lib/realtime/tucs-live.ts`: cliente del widget de tucs.es (`POST admin-ajax.php`, `action=loadRealTimeLines`, `idBusStop` = `stop_id` del GTFS). Caché 45 s por parada, cola global 1 req/s, timeout 8 s + 2 reintentos, parser JSON/HTML/texto, estado del upstream (`/api/health` → `realtime.tucs_live`). User-Agent identificable sin la palabra «Bot» (el cortafuegos de tucs.es responde 503 a ese término). Desactivable con `TUCS_LIVE_ENABLED=false`.
- `src/lib/realtime/tucs-merge.ts`: `mergeTucsArrivals()` asocia cada llegada a la salida programada de su línea con hora más cercana (≤ 25 min) y calcula el retraso; las llegadas sin horario asociado se añaden como salidas en directo (`trip_id` `tucs-live:*`). `applyRealtime()` lo usa para las paradas del feed `urban`; si tucs.es no responde o no tiene datos, se sirve el horario GTFS sin cambios.
- Endpoint público `GET /api/transport/live/tucs?stop=N` con envoltura `{ data | error, fetchedAt, source, cached, disclaimer }`.
- Riesgo asumido por el propietario: no hay acuerdo con TUCS/ACCSA; la solicitud formal está en docs/solicitud-datos-transporte.md.

## Transporte en tiempo real (fase 25)

- `src/lib/realtime/gtfs-rt.ts`: parser GTFS-RT JSON (camelCase o snake_case) para `vehicle_positions` y `trip_updates`, con caché en proceso de 20 s y feeds configurables por entorno (`RENFE_GTFS_RT_*` activos por defecto; `URBAN_GTFS_RT_*` y `GVA_GTFS_RT_*` a la espera de que TUCS y la GVA publiquen).
- `src/lib/data/realtime.ts`: `getLiveVehicles()` cruza los vehículos con `transport_trips` (solo nuestros viajes) y añade línea, destino, parada y retraso; `applyRealtime()` aplica a las salidas programadas el retraso de la parada (o el último conocido / global) y las cancelaciones.
- API: `GET /api/transport/realtime?kind=` (s-maxage 15) y `GET /api/transport/stops/[id]/departures` con `realtime`, `delay_seconds`, `expected_time`, `cancelled`.
- UI: `LiveTransportMap` (mapa MapLibre con vehículos, refresco 20 s, pausa en pestaña oculta, sin re-encajar) en `/transporte` y en las líneas con feed RT; `LiveDepartures` (refresco 30 s, cuenta atrás, hora prevista tachando la programada) en cada parada, con HTML inicial servido desde el servidor.
- Navegación: Transporte segundo en la cabecera y pestaña propia en la barra inferior; `/explorar` agrupa el resto. Portada: tarjeta «Cercanías C6 en directo» con el recuento real.
- Límite honesto: el bus urbano no tiene tiempo real oficial; la web lo dice así y muestra horario programado + avisos de TUCS. En cuanto exista un feed, basta la variable de entorno.

## Identidad visual (fases 25 y 28)

- Fase 28: migración completa de iconos a Phosphor (41 ficheros; `@phosphor-icons/react/dist/ssr` en componentes de servidor y `@phosphor-icons/react` en cliente). Lucide ya no se usa. Barrido de desbordamiento horizontal a 375 px en 28 páginas: columnas de fichas con `min-w-0`, tarjetas de parada/línea acotadas, listas de una columna explícitas.

## Identidad visual (fase 25)

- Fotografía real con licencia libre en la portada (Plaça Major, CC BY-SA) y en fichas/guías; placeholders por categoría con iconos Phosphor duotone donde no hay foto verificada.
- Iconografía Phosphor (duotone/fill) en navegación, cabecera, transporte, badges y placeholders; Lucide se mantiene en el resto hasta completar la migración.
- Tarjetas con anillo suave (`ring-foreground/[0.07]`) y sombra sutil; badge «EXCLUSIVO WEB» sólido en `sun-ink` (sin degradados ni destellos).

## Fotos libres (fase 24b)

- `src/lib/images/wikimedia.ts`: `findFreeImage()` resuelve una foto libre por referencia OSM (`wikimedia_commons`, `image` de Commons, `wikidata` → P18) o por búsqueda en Wikidata con verificación de coordenadas (≤ 400 m); `resolveCommonsFile()` acepta solo licencias libres y devuelve miniatura de 1200 px, autor, licencia y enlace.
- `src/lib/data/images.ts`: `enrichPlaceImages()` recorre los lugares publicados sin foto (prioridad: patrimonio y espacios públicos, y los que traen referencias), guarda `image_url`/`image_credit`/`image_credit_url` y marca `image_checked_at` para no repetir en 30 días. Cron diario (`/api/admin/sync/images`, 60 lugares) y CLI `npm run sync:images [n]`.
- El sink de Supabase conserva `image_*`, `verified`, `business_id`, `featured` y `sponsored` al reescribir una fila de OSM (`preserve`), y el adaptador OSM guarda `external_refs`.
- Sin foto verificada: `CategoryPlaceholder` (icono y tono por categoría), nunca una foto genérica que pueda confundirse con el local.

## Cache Components (Next 16): evaluado y aplazado

Experimento del 2026-09-06 con `cacheComponents: true` y sin los cuatro `export const dynamic = "force-dynamic"` (incompatibles con la opción):

- El build falla en la primera página (`/acerca-de`): «uncached or runtime data during prerendering». La causa es estructural: el layout raíz llama a `getLocale()` (`headers()`/`cookies()`) para el idioma y todas las páginas leen la base de datos sin `use cache`, así que cada ruta es dinámica fuera de un `<Suspense>`.
- Para activarlo habría que (1) mover la resolución de idioma a un segmento `[locale]` o envolver cabecera, pie y `children` en `Suspense` (el shell estático quedaría vacío, sin beneficio real), (2) etiquetar con `use cache` + `cacheTag` cada acceso a datos y (3) invalidar con `updateTag` en los sincronizadores y en las acciones de admin; las rutas API que leen `request.url` también necesitarían `connection()`.
- Beneficio esperado hoy: pequeño. La capa de datos ya cachea en memoria con TTL por instancia, Fluid Compute mantiene instancias calientes y el TTFB medido en producción es bajo (Lighthouse móvil 90+).

Decisión: seguir con render dinámico + caché propia. Revisar cuando se pase a plan Pro o si el coste por invocación crece; entonces hacerlo en una sesión dedicada empezando por el idioma.

## Rutas localizadas (fase 16)

- Español en la raíz; `/va/...` y `/en/...` se reescriben en `proxy.ts` a la misma página con cabecera `x-locale` (y cookie `lang`). `getLocale()` prioriza la cabecera.
- `buildMetadata` y el sitemap emiten `hreflang` (es, va, en, x-default). El selector de idioma navega a la URL localizada.
- Alcance actual: la interfaz (navegación, secciones, pie) está traducida; los textos editoriales de las páginas y el contenido de fuentes externas se muestran en su idioma original. Los enlaces internos no conservan el prefijo (el idioma persiste por cookie).

## Fase final: Renfe, alertas activas, push y RGPD

- `gtfs_renfe`: GTFS estático de Cercanías (C6 València–Castelló). Cada fichero del zip se descomprime **en streaming** (`parseZipCsvEntry`: fflate `Unzip` en trozos de 16 KB → `TextDecoder` → parser CSV incremental) y las filas se filtran por columna (`{ column, values }`) antes de crear objetos, de modo que `stop_times.txt` (284 MB, 1,9 M filas) nunca se materializa. Pico medido con el zip real de Renfe: ~240 MB de RSS frente a ~540 MB con `unzipSync` (`npx tsx scripts/bench/measure-renfe.ts <zip>`), holgado para la función de Vercel.
- Alertas de alquiler activas: al **publicar** un anuncio (`updateRental` → PUBLISHED) se avisa por email a las alertas que encajan (`notifyRentalAlerts`) y se envía un push al tema `rentals`.
- Web push (`lib/push`): suscripciones VAPID con opt-in explícito en `/cuenta` (`PushOptIn`), `POST/DELETE /api/push/subscribe`, manejadores `push`/`notificationclick` en el service worker, `sendPush(topic, payload)` que elimina suscripciones caducadas. Activo solo con `NEXT_PUBLIC_VAPID_PUBLIC_KEY` + `VAPID_PRIVATE_KEY` (`npx web-push generate-vapid-keys`).
- RGPD: `/admin/usuarios` → «Eliminar cuenta y datos» (`deleteUserAndData`: anuncios, imágenes, leads, reclamaciones, suscripciones push, desvinculación de negocios y borrado en Auth).
- Captcha opcional (Turnstile) y `instrumentation.ts` (errores de servidor → logs JSON y Sentry sin SDK).
