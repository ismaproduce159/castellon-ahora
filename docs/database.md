# Base de datos (Supabase / PostgreSQL)

Migraciones en `supabase/migrations/`:

- `0001_init.sql`: extensiones (postgis, pg_trgm, unaccent, pgcrypto), enums, tablas, índices, triggers `updated_at`, funciones y RLS.
- `0002_seed_reference.sql`: fuentes, categorías de lugares/eventos, zonas de alquiler.
- `0003_business_claims_alerts.sql`: `business_claims.business_name` e índices de reclamaciones y alertas.
- `0004_favorites_meta_billing.sql`: `user_favorites.meta`, tabla `billing_events`, `businesses.plan_expires_at`.
- `0005_osm_places_source.sql`: fuente `osm_places`.
- `0006_search_places_category.sql`: `search_all` también busca por categoría/subcategoría de lugar.
- `0007_renfe_push.sql`: fuente `gtfs_renfe` y tabla `push_subscriptions`.

Tablas: `sources`, `source_sync_runs`, `source_errors`, `place_categories`, `event_categories`, `events`, `businesses`, `places`, `business_claims`, `news`, `beaches`, `weather_snapshots`, `transport_agencies|routes|stops|trips|stop_times|calendar|calendar_dates|shapes|alerts`, `rental_zones`, `rental_listings`, `rental_images`, `rental_leads`, `rental_reports`, `rental_favorites`, `rental_alerts`, `promotions`, `promotion_redemptions`, `user_profiles`, `admin_users`, `user_favorites`, `business_analytics`, `featured_content`.

Funciones: `places_within_radius`, `rentals_within_radius`, `events_near`, `stops_near`, `transport_service_active`, `transport_departures`, `search_all` (trigram + unaccent).

RLS: lectura pública de contenido publicado; escrituras solo con service role (servidor) salvo perfil/favoritos del propio usuario y lectura de leads por el propietario del anuncio. Bucket `rental-images` público de lectura; subida desde servidor.

Procedencia obligatoria en contenido externo: `source_id`, `source_name`, `source_url`, `source_external_id`, `source_hash`, `scraped_at`, `source_updated_at`.

Seed: `npm run db:seed` (lugares curados, playas, zonas) y `-- --demo` para datos ficticios marcados `is_demo=true`.
