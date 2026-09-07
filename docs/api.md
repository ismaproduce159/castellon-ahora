# API interna (JSON)

Base: `https://castellon-ahora.vercel.app/api`. Todas las respuestas son JSON en snake_case (misma forma que la base de datos), con `Cache-Control` público en lecturas. Pensada para la web y para una futura app móvil (Flutter/React Native).

| Método | Ruta | Parámetros | Descripción |
| --- | --- | --- | --- |
| GET | `/events` | `from`, `to` (YYYY-MM-DD), `category`, `free`, `q`, `limit` | Eventos oficiales vigentes |
| GET | `/events/today` · `/events/weekend` | — | Hoy / fin de semana (Europe/Madrid) |
| GET | `/places` | `category`, `district`, `q`, `featured`, `limit` | Directorio (curado + OpenStreetMap) |
| GET | `/places/nearby` | `lat`, `lng`, `radius` (m), `category`, `limit` | Lugares cercanos (PostGIS) |
| GET | `/beaches` | — | Playas |
| GET | `/weather` | — | Último snapshot (AEMET/Open-Meteo + mar + avisos Meteoalarm) |
| GET | `/transport/routes` | `kind` (URBANO, INTERURBANO, TRAM, CERCANIAS) | Líneas |
| GET | `/transport/stops` | `q`, `kind`, `limit` · o `lat`, `lng`, `radius` | Paradas / paradas cercanas |
| GET | `/transport/stops/{id}/departures` | — | Próximas salidas programadas (no tiempo real) |
| GET | `/news` | `limit`, `topic`, `prioritized` | Noticias oficiales (resumen + enlace) |
| GET | `/promotions` · `/promotions/active` | `district`, `category`, `limit` | Promociones activas |
| POST | `/promotions/{id}/claim` | — | Canje: código + token + URL de verificación (cookie `ca_sid`) |
| GET | `/rentals` | filtros de `RentalFiltersSchema` (`max_price`, `bedrooms`, `zone`, `pets`…) | Anuncios publicados (ubicación aproximada) |
| GET | `/rentals/{slug}` · `/rentals/nearby` | — · `lat`, `lng`, `radius` | Detalle · cercanos |
| POST | `/rentals/submit` | JSON del wizard (`RentalSubmissionSchema`) | Crea anuncio en PENDING |
| POST | `/rentals/images` | multipart `listing_id`, `file`, `position`, `cover` | Sube imagen (WebP, sin EXIF) |
| POST | `/rentals/leads` · `/rentals/reports` · `/rentals/alerts` | JSON | Solicitud de contacto · reporte · alerta |
| POST | `/business/claims` | JSON | Reclamar ficha de negocio |
| GET | `/search` | `q` | Búsqueda global con sinónimos |
| POST | `/analytics` | `{event, entity_type, entity_id}` | Beacon (solo con `ca_consent=all`) |
| POST/DELETE | `/push/subscribe` | PushSubscription JSON | Suscripción web push (opt-in) |
| POST | `/billing/checkout` · `/billing/webhook` | — | Pagos (desactivados sin Stripe) |
| POST/GET | `/admin/sync/{grupo\|fuente}` | `Authorization: Bearer CRON_SECRET` | Sincronización (cron/admin) |

Protecciones en escrituras públicas: honeypot `website`, rate limit por IP (hash), captcha Turnstile opcional (`captcha_token`), validación Zod. Errores: `{ "error": "mensaje" }` con 4xx/5xx; fuentes caídas → 503 «Información temporalmente no disponible».

## Salud del servicio

`GET /api/health` (público, `Cache-Control: no-store`) devuelve el estado para monitorización externa:

```json
{ "status": "ok | degraded | down", "mode": "db | memory", "db": { "ok": true, "latency_ms": 42 }, "sources": [{ "id": "castello_tourism_agenda", "status": "ONLINE", "last_run": "…", "last_run_status": "SUCCESS", "last_success": "…", "age_minutes": 35, "frequency_minutes": 120 }], "problems": [], "warnings": ["castello_agenda", "gtfs_urban"], "version": { "commit": "3d72c7d", "env": "production", "region": "cdg1" } }
```

- `ok`: base de datos accesible y todas las fuentes no opcionales al día. `degraded` (HTTP 200): alguna fuente no opcional `OFFLINE`/`DEGRADED`; las opcionales (`optional: true` en su definición: agenda.castello.es caída, GTFS urbano sin URL) solo aparecen en `warnings`; la web sigue sirviendo el último dato válido. `down` (HTTP 503): la base de datos no responde.
- Recomendado: un monitor gratuito (UptimeRobot, Better Stack) que consulte `/api/health` cada 5 minutos y alerte si el HTTP no es 200 o si el cuerpo no contiene `"status":"ok"`.

