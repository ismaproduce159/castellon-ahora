-- ============================================================================
-- Castellón Ahora — esquema inicial
-- Convención: snake_case; ids de texto para contenido externo (`<source>:<external_id>`)
-- y uuid para contenido propio. Toda fila externa conserva su procedencia.
-- ============================================================================

create extension if not exists postgis;
create extension if not exists pg_trgm;
create extension if not exists unaccent;
create extension if not exists pgcrypto;

-- ----------------------------------------------------------------------------
-- Enums
-- ----------------------------------------------------------------------------
do $$ begin
  create type source_type as enum ('api','open_data','gtfs','rss','json','html','manual','curated','demo');
exception when duplicate_object then null; end $$;
do $$ begin
  create type location_precision as enum ('EXACT','APPROXIMATE','DISTRICT_ONLY');
exception when duplicate_object then null; end $$;
do $$ begin
  create type rental_status as enum ('DRAFT','PENDING','PUBLISHED','REJECTED','EXPIRED','RENTED','ARCHIVED');
exception when duplicate_object then null; end $$;
do $$ begin
  create type owner_type as enum ('PRIVATE_OWNER','AGENCY','BUSINESS','ADMIN');
exception when duplicate_object then null; end $$;
do $$ begin
  create type promotion_status as enum ('DRAFT','PENDING','ACTIVE','PAUSED','EXPIRED','REJECTED');
exception when duplicate_object then null; end $$;
do $$ begin
  create type discount_type as enum ('PERCENTAGE','FIXED_AMOUNT','FREE_ITEM','TWO_FOR_ONE','SPECIAL_PRICE','OTHER');
exception when duplicate_object then null; end $$;
do $$ begin
  create type lead_status as enum ('NEW','CONTACTED','QUALIFIED','CLOSED','SPAM');
exception when duplicate_object then null; end $$;
do $$ begin
  create type transport_kind as enum ('URBANO','INTERURBANO','TRAM','CERCANIAS');
exception when duplicate_object then null; end $$;
do $$ begin
  create type sync_status as enum ('RUNNING','SUCCESS','PARTIAL','FAILED','SKIPPED');
exception when duplicate_object then null; end $$;

-- ----------------------------------------------------------------------------
-- Utilidades
-- ----------------------------------------------------------------------------
create or replace function public.set_updated_at() returns trigger language plpgsql as $$
begin new.updated_at = now(); return new; end $$;

create or replace function public.immutable_unaccent(text) returns text
language sql immutable parallel safe as $$ select public.unaccent('public.unaccent', $1) $$;

-- ----------------------------------------------------------------------------
-- Fuentes y observabilidad
-- ----------------------------------------------------------------------------
create table if not exists public.sources (
  id text primary key,
  name text not null,
  owner text not null,
  url text not null,
  kind source_type not null,
  licence text,
  attribution text,
  frequency_minutes int not null default 60,
  restrictions text,
  enabled boolean not null default true,
  last_reviewed date,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.source_sync_runs (
  id uuid primary key,
  source_id text not null,
  status sync_status not null,
  started_at timestamptz not null,
  finished_at timestamptz,
  duration_ms int,
  items_fetched int not null default 0,
  items_created int not null default 0,
  items_updated int not null default 0,
  items_unchanged int not null default 0,
  items_invalid int not null default 0,
  error_count int not null default 0,
  message text,
  triggered_by text
);
create index if not exists source_sync_runs_source_idx on public.source_sync_runs (source_id, started_at desc);

create table if not exists public.source_errors (
  id uuid primary key,
  source_id text not null,
  run_id uuid,
  level text not null check (level in ('warn','error')),
  message text not null,
  context jsonb,
  created_at timestamptz not null default now()
);
create index if not exists source_errors_source_idx on public.source_errors (source_id, created_at desc);

-- ----------------------------------------------------------------------------
-- Categorías
-- ----------------------------------------------------------------------------
create table if not exists public.place_categories (
  slug text primary key,
  label text not null,
  "group" text not null,
  sort_order int not null default 0
);
create table if not exists public.event_categories (
  slug text primary key,
  label text not null,
  sort_order int not null default 0
);

-- ----------------------------------------------------------------------------
-- Eventos
-- ----------------------------------------------------------------------------
create table if not exists public.events (
  id text primary key,
  slug text not null,
  title text not null,
  description text,
  short_description text,
  start_date date not null,
  end_date date,
  start_time text,
  end_time text,
  venue text,
  address text,
  latitude double precision,
  longitude double precision,
  geom geography(Point, 4326) generated always as (
    case when latitude is not null and longitude is not null then ST_SetSRID(ST_MakePoint(longitude, latitude), 4326)::geography end
  ) stored,
  category text not null default 'otros',
  price text,
  is_free boolean not null default false,
  ticket_url text,
  image_url text,
  language text not null default 'es',
  official_source boolean not null default true,
  featured boolean not null default false,
  status text not null default 'PUBLISHED',
  source_id text not null references public.sources(id),
  source_name text not null,
  source_url text,
  source_external_id text,
  source_hash text,
  scraped_at timestamptz,
  source_updated_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create unique index if not exists events_slug_idx on public.events (slug);
create index if not exists events_dates_idx on public.events (start_date, end_date);
create index if not exists events_source_idx on public.events (source_id);
create index if not exists events_geom_idx on public.events using gist (geom);
create index if not exists events_title_trgm on public.events using gin (immutable_unaccent(lower(title)) gin_trgm_ops);
drop trigger if exists events_updated on public.events;
create trigger events_updated before update on public.events for each row execute function public.set_updated_at();

-- ----------------------------------------------------------------------------
-- Lugares
-- ----------------------------------------------------------------------------
create table if not exists public.businesses (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  legal_name text,
  contact_email text,
  contact_phone text,
  owner_user_id uuid,
  plan text not null default 'FREE' check (plan in ('FREE','PRO','AGENCY','PREMIUM')),
  verified boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.places (
  id text primary key,
  slug text not null unique,
  name text not null,
  description text,
  category text not null references public.place_categories(slug),
  subcategory text,
  address text,
  postal_code text,
  district text,
  latitude double precision,
  longitude double precision,
  geom geography(Point, 4326) generated always as (
    case when latitude is not null and longitude is not null then ST_SetSRID(ST_MakePoint(longitude, latitude), 4326)::geography end
  ) stored,
  phone text,
  website text,
  instagram text,
  facebook text,
  opening_hours jsonb,
  price_range text,
  image_url text,
  featured boolean not null default false,
  sponsored boolean not null default false,
  verified boolean not null default false,
  source_type source_type not null default 'manual',
  source_last_updated text,
  business_id uuid references public.businesses(id),
  status text not null default 'PUBLISHED',
  source_id text not null default 'admin',
  source_name text not null default 'Castellón Ahora',
  source_url text,
  source_external_id text,
  source_hash text,
  scraped_at timestamptz,
  source_updated_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index if not exists places_category_idx on public.places (category);
create index if not exists places_geom_idx on public.places using gist (geom);
create index if not exists places_name_trgm on public.places using gin (immutable_unaccent(lower(name)) gin_trgm_ops);
drop trigger if exists places_updated on public.places;
create trigger places_updated before update on public.places for each row execute function public.set_updated_at();

create table if not exists public.business_claims (
  id uuid primary key default gen_random_uuid(),
  place_id text references public.places(id) on delete cascade,
  business_id uuid references public.businesses(id),
  user_id uuid,
  requester_name text not null,
  requester_email text not null,
  requester_phone text,
  message text,
  status text not null default 'PENDING' check (status in ('PENDING','VERIFYING','APPROVED','REJECTED')),
  created_at timestamptz not null default now(),
  resolved_at timestamptz
);

-- ----------------------------------------------------------------------------
-- Noticias
-- ----------------------------------------------------------------------------
create table if not exists public.news (
  id text primary key,
  slug text not null unique,
  title text not null,
  summary text,
  category text,
  topics text[] not null default '{}',
  published_at timestamptz not null,
  image_url text,
  official boolean not null default true,
  priority int not null default 0,
  source_id text not null references public.sources(id),
  source_name text not null,
  source_url text,
  source_external_id text,
  source_hash text,
  scraped_at timestamptz,
  source_updated_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index if not exists news_published_idx on public.news (published_at desc);

-- ----------------------------------------------------------------------------
-- Playas
-- ----------------------------------------------------------------------------
create table if not exists public.beaches (
  id text primary key,
  slug text not null unique,
  name text not null,
  description text,
  image_url text,
  latitude double precision not null,
  longitude double precision not null,
  length_m int,
  sand_type text,
  services text[] not null default '{}',
  accessibility text,
  parking text,
  transport text,
  distinctions jsonb not null default '[]',
  lifeguard_info text,
  lifeguard_valid_from date,
  lifeguard_valid_until date,
  sea_state text,
  sea_state_updated_at timestamptz,
  source_url text,
  source_name text,
  last_updated timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- ----------------------------------------------------------------------------
-- Meteorología
-- ----------------------------------------------------------------------------
create table if not exists public.weather_snapshots (
  id uuid primary key default gen_random_uuid(),
  location text not null,
  current_temp double precision,
  current_sky text,
  current_sky_code text,
  current_wind_kmh double precision,
  current_wind_direction text,
  current_humidity double precision,
  days jsonb not null default '[]',
  warnings jsonb not null default '[]',
  sea jsonb,
  source_id text not null,
  source_name text not null,
  source_url text,
  fetched_at timestamptz not null default now(),
  source_updated_at timestamptz
);
create index if not exists weather_fetched_idx on public.weather_snapshots (fetched_at desc);

-- ----------------------------------------------------------------------------
-- Transporte (GTFS normalizado)
-- ----------------------------------------------------------------------------
create table if not exists public.transport_agencies (
  id text primary key, feed_id text not null, agency_id text not null, name text not null, url text,
  timezone text not null default 'Europe/Madrid', kind transport_kind not null
);
create table if not exists public.transport_routes (
  id text primary key, feed_id text not null, route_id text not null, agency_id text not null, agency_name text,
  short_name text not null, long_name text not null, route_type int not null, kind transport_kind not null,
  color text, text_color text, municipalities text[] not null default '{}'
);
create index if not exists transport_routes_feed_idx on public.transport_routes (feed_id);
create table if not exists public.transport_stops (
  id text primary key, feed_id text not null, stop_id text not null, name text not null,
  latitude double precision not null, longitude double precision not null,
  geom geography(Point, 4326) generated always as (ST_SetSRID(ST_MakePoint(longitude, latitude), 4326)::geography) stored,
  kind transport_kind not null, municipality text, route_short_names text[] not null default '{}'
);
create index if not exists transport_stops_geom_idx on public.transport_stops using gist (geom);
create table if not exists public.transport_trips (
  id text primary key, feed_id text not null, trip_id text not null, route_id text not null, service_id text not null,
  headsign text, direction_id text, shape_id text
);
create index if not exists transport_trips_route_idx on public.transport_trips (route_id);
create table if not exists public.transport_stop_times (
  feed_id text not null, trip_id text not null, stop_id text not null,
  arrival_time text not null, departure_time text not null, stop_sequence int not null,
  primary key (trip_id, stop_sequence)
);
create index if not exists transport_stop_times_stop_idx on public.transport_stop_times (stop_id);
create table if not exists public.transport_calendar (
  feed_id text not null, service_id text not null,
  monday boolean, tuesday boolean, wednesday boolean, thursday boolean, friday boolean, saturday boolean, sunday boolean,
  start_date text not null, end_date text not null, primary key (feed_id, service_id)
);
create table if not exists public.transport_calendar_dates (
  feed_id text not null, service_id text not null, date text not null, exception_type int not null,
  primary key (feed_id, service_id, date)
);
create table if not exists public.transport_shapes (
  id text primary key, feed_id text not null, shape_id text not null, geometry jsonb not null
);
create table if not exists public.transport_alerts (
  id text primary key, kind transport_kind not null, title text not null, body text,
  route_short_names text[] not null default '{}', valid_from timestamptz, valid_until timestamptz, published_at timestamptz,
  source_id text not null, source_name text not null, source_url text, source_external_id text, source_hash text,
  scraped_at timestamptz, created_at timestamptz not null default now()
);

-- ----------------------------------------------------------------------------
-- Alquileres
-- ----------------------------------------------------------------------------
create table if not exists public.rental_zones (
  slug text primary key, name text not null, description text,
  latitude double precision, longitude double precision, official boolean not null default false, sort_order int not null default 0
);

create table if not exists public.rental_listings (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique,
  title text not null,
  description text not null,
  category text not null default 'VIVIENDA',
  rental_type text not null,
  property_type text not null,
  transaction_type text not null default 'RENT',
  price numeric(10,2) not null,
  currency text not null default 'EUR',
  deposit numeric(10,2),
  fees text,
  bedrooms int, bathrooms int, area_m2 numeric(8,2), floor text,
  elevator boolean not null default false, furnished boolean not null default false, pets_allowed boolean not null default false,
  air_conditioning boolean not null default false, heating boolean not null default false, terrace boolean not null default false,
  balcony boolean not null default false, parking boolean not null default false, pool boolean not null default false,
  accessible boolean not null default false,
  address_public text, district text, zone_slug text references public.rental_zones(slug),
  city text not null default 'Castelló de la Plana', postal_code text,
  latitude double precision, longitude double precision,
  geom geography(Point, 4326) generated always as (
    case when latitude is not null and longitude is not null then ST_SetSRID(ST_MakePoint(longitude, latitude), 4326)::geography end
  ) stored,
  location_precision location_precision not null default 'APPROXIMATE',
  available_from date, available_until date, minimum_stay text, maximum_stay text,
  contact_name text not null, contact_phone text, contact_email text, whatsapp text, agency_name text,
  owner_type owner_type not null default 'PRIVATE_OWNER',
  owner_user_id uuid,
  featured boolean not null default false, sponsored boolean not null default false, verified boolean not null default false,
  verification_label text,
  status rental_status not null default 'PENDING',
  is_demo boolean not null default false,
  views int not null default 0, leads int not null default 0,
  published_at timestamptz, expires_at timestamptz,
  created_at timestamptz not null default now(), updated_at timestamptz not null default now()
);
create index if not exists rental_listings_status_idx on public.rental_listings (status, published_at desc);
create index if not exists rental_listings_price_idx on public.rental_listings (price);
create index if not exists rental_listings_geom_idx on public.rental_listings using gist (geom);
create index if not exists rental_listings_title_trgm on public.rental_listings using gin (immutable_unaccent(lower(title)) gin_trgm_ops);
drop trigger if exists rental_listings_updated on public.rental_listings;
create trigger rental_listings_updated before update on public.rental_listings for each row execute function public.set_updated_at();

create table if not exists public.rental_images (
  id uuid primary key default gen_random_uuid(),
  rental_listing_id uuid not null references public.rental_listings(id) on delete cascade,
  url text not null, thumbnail_url text, width int, height int,
  position int not null default 0, cover boolean not null default false, hash text,
  created_at timestamptz not null default now()
);
create index if not exists rental_images_listing_idx on public.rental_images (rental_listing_id, position);

create table if not exists public.rental_leads (
  id uuid primary key default gen_random_uuid(),
  rental_listing_id uuid not null references public.rental_listings(id) on delete cascade,
  name text not null, email text, phone text, message text not null,
  preferred_contact text not null default 'EMAIL',
  status lead_status not null default 'NEW',
  utm_source text, utm_medium text, utm_campaign text,
  created_at timestamptz not null default now()
);
create index if not exists rental_leads_listing_idx on public.rental_leads (rental_listing_id, created_at desc);

create table if not exists public.rental_reports (
  id uuid primary key default gen_random_uuid(),
  rental_listing_id uuid not null references public.rental_listings(id) on delete cascade,
  reason text not null, details text, reporter_email text,
  status text not null default 'OPEN' check (status in ('OPEN','REVIEWED','DISMISSED','ACTIONED')),
  created_at timestamptz not null default now()
);

create table if not exists public.rental_favorites (
  user_id uuid not null, rental_listing_id uuid not null references public.rental_listings(id) on delete cascade,
  created_at timestamptz not null default now(), primary key (user_id, rental_listing_id)
);

create table if not exists public.rental_alerts (
  id uuid primary key default gen_random_uuid(),
  email text not null, zone_slug text, max_price numeric(10,2), min_bedrooms int, property_type text,
  active boolean not null default true, confirmed_at timestamptz, created_at timestamptz not null default now()
);

-- ----------------------------------------------------------------------------
-- Promociones
-- ----------------------------------------------------------------------------
create table if not exists public.promotions (
  id uuid primary key default gen_random_uuid(),
  business_id uuid references public.businesses(id),
  business_name text not null,
  place_id text references public.places(id),
  title text not null, slug text not null unique, description text, conditions text,
  discount_type discount_type not null, discount_value numeric(10,2), headline text, promo_code text,
  redemption_methods text[] not null default '{CODE,QR}', redirect_url text,
  start_at timestamptz not null, end_at timestamptz,
  maximum_redemptions int, current_redemptions int not null default 0,
  featured boolean not null default false, sponsored boolean not null default false, web_exclusive boolean not null default true,
  status promotion_status not null default 'PENDING', terms text, image_url text, category text, district text,
  latitude double precision, longitude double precision,
  geom geography(Point, 4326) generated always as (
    case when latitude is not null and longitude is not null then ST_SetSRID(ST_MakePoint(longitude, latitude), 4326)::geography end
  ) stored,
  is_demo boolean not null default false,
  created_at timestamptz not null default now(), updated_at timestamptz not null default now()
);
create index if not exists promotions_status_idx on public.promotions (status, end_at);
create index if not exists promotions_geom_idx on public.promotions using gist (geom);

create table if not exists public.promotion_redemptions (
  id uuid primary key default gen_random_uuid(),
  promotion_id uuid not null references public.promotions(id) on delete cascade,
  anonymous_session_id text not null,
  user_id uuid,
  code text not null,
  token text not null unique,
  created_at timestamptz not null default now(),
  redeemed_at timestamptz,
  business_confirmed boolean not null default false,
  metadata jsonb
);
create index if not exists promotion_redemptions_promo_idx on public.promotion_redemptions (promotion_id, created_at desc);

-- ----------------------------------------------------------------------------
-- Usuarios, administración, analytics, destacados
-- ----------------------------------------------------------------------------
create table if not exists public.user_profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  display_name text, role text not null default 'user' check (role in ('user','business','agency','admin')),
  locale text not null default 'es', created_at timestamptz not null default now()
);
create table if not exists public.admin_users (
  user_id uuid primary key references auth.users(id) on delete cascade,
  email text not null unique, created_at timestamptz not null default now()
);
create table if not exists public.user_favorites (
  user_id uuid not null references auth.users(id) on delete cascade,
  entity_type text not null check (entity_type in ('place','event','beach','rental','promotion')),
  entity_id text not null, created_at timestamptz not null default now(),
  primary key (user_id, entity_type, entity_id)
);
create table if not exists public.business_analytics (
  id bigint generated always as identity primary key,
  event_name text not null,
  entity_type text, entity_id text, business_id uuid,
  anonymous_session_id text, created_at timestamptz not null default now(), metadata jsonb
);
create index if not exists business_analytics_entity_idx on public.business_analytics (entity_type, entity_id, created_at desc);
create table if not exists public.featured_content (
  id uuid primary key default gen_random_uuid(),
  slot text not null, entity_type text not null, entity_id text not null,
  starts_at timestamptz not null default now(), ends_at timestamptz, sort_order int not null default 0, paid boolean not null default false
);

-- ----------------------------------------------------------------------------
-- Funciones geográficas y de consulta
-- ----------------------------------------------------------------------------
create or replace function public.places_within_radius(lat double precision, lng double precision, radius_m int, cat text default null, max_rows int default 30)
returns table (id text, distance_m double precision) language sql stable as $$
  select p.id, ST_Distance(p.geom, ST_SetSRID(ST_MakePoint(lng, lat), 4326)::geography) as distance_m
  from public.places p
  where p.status = 'PUBLISHED' and p.geom is not null
    and (cat is null or p.category = cat)
    and ST_DWithin(p.geom, ST_SetSRID(ST_MakePoint(lng, lat), 4326)::geography, radius_m)
  order by distance_m limit max_rows
$$;

create or replace function public.rentals_within_radius(lat double precision, lng double precision, radius_m int, max_rows int default 30)
returns table (id uuid, distance_m double precision) language sql stable as $$
  select r.id, ST_Distance(r.geom, ST_SetSRID(ST_MakePoint(lng, lat), 4326)::geography)
  from public.rental_listings r
  where r.status = 'PUBLISHED' and r.geom is not null
    and ST_DWithin(r.geom, ST_SetSRID(ST_MakePoint(lng, lat), 4326)::geography, radius_m)
  order by 2 limit max_rows
$$;

create or replace function public.events_near(lat double precision, lng double precision, radius_m int, from_date date, to_date date, max_rows int default 30)
returns table (id text, distance_m double precision) language sql stable as $$
  select e.id, ST_Distance(e.geom, ST_SetSRID(ST_MakePoint(lng, lat), 4326)::geography)
  from public.events e
  where e.status = 'PUBLISHED' and e.geom is not null
    and e.start_date <= to_date and coalesce(e.end_date, e.start_date) >= from_date
    and ST_DWithin(e.geom, ST_SetSRID(ST_MakePoint(lng, lat), 4326)::geography, radius_m)
  order by 2 limit max_rows
$$;

create or replace function public.stops_near(lat double precision, lng double precision, radius_m int default 500, max_rows int default 15)
returns table (id text, distance_m double precision) language sql stable as $$
  select s.id, ST_Distance(s.geom, ST_SetSRID(ST_MakePoint(lng, lat), 4326)::geography)
  from public.transport_stops s
  where ST_DWithin(s.geom, ST_SetSRID(ST_MakePoint(lng, lat), 4326)::geography, radius_m)
  order by 2 limit max_rows
$$;

-- ¿Servicio activo en una fecha (YYYYMMDD)?
create or replace function public.transport_service_active(p_feed text, p_service text, p_date text)
returns boolean language plpgsql stable as $$
declare ex int; c record; dow int;
begin
  select exception_type into ex from public.transport_calendar_dates where feed_id = p_feed and service_id = p_service and date = p_date;
  if found then return ex = 1; end if;
  select * into c from public.transport_calendar where feed_id = p_feed and service_id = p_service;
  if not found then return false; end if;
  if p_date < c.start_date or p_date > c.end_date then return false; end if;
  dow := extract(dow from to_date(p_date, 'YYYYMMDD'));
  return case dow when 0 then c.sunday when 1 then c.monday when 2 then c.tuesday when 3 then c.wednesday when 4 then c.thursday when 5 then c.friday else c.saturday end;
end $$;

-- Próximas salidas programadas desde una parada (id completo `feed:stop`)
create or replace function public.transport_departures(p_stop_id text, p_service_date text, p_from_seconds int, p_window_seconds int default 7200, max_rows int default 12)
returns table (route_id text, route_short_name text, route_long_name text, kind transport_kind, headsign text, trip_id text, departure_time text, seconds int)
language sql stable as $$
  with st as (
    select st.trip_id, st.departure_time,
      (split_part(st.departure_time, ':', 1)::int * 3600 + split_part(st.departure_time, ':', 2)::int * 60 + split_part(st.departure_time, ':', 3)::int) as secs,
      st.feed_id
    from public.transport_stop_times st where st.stop_id = p_stop_id
  )
  select r.id, r.short_name, r.long_name, r.kind, t.headsign, t.id, st.departure_time, st.secs
  from st join public.transport_trips t on t.id = st.trip_id join public.transport_routes r on r.id = t.route_id
  where st.secs between p_from_seconds - 60 and p_from_seconds + p_window_seconds
    and public.transport_service_active(st.feed_id, t.service_id, p_service_date)
  order by st.secs limit max_rows
$$;

-- Búsqueda global tolerante a acentos con similitud trigram
create or replace function public.search_all(q text, max_rows int default 40)
returns table (entity_type text, id text, slug text, title text, subtitle text, score real) language sql stable as $$
  with nq as (select immutable_unaccent(lower(q)) as q)
  select * from (
    select 'event', e.id, e.slug, e.title, coalesce(e.venue, e.start_date::text), similarity(immutable_unaccent(lower(e.title)), nq.q) from public.events e, nq where e.status='PUBLISHED' and coalesce(e.end_date,e.start_date) >= current_date and immutable_unaccent(lower(e.title)) % nq.q
    union all
    select 'place', p.id, p.slug, p.name, p.category, similarity(immutable_unaccent(lower(p.name)), nq.q) from public.places p, nq where p.status='PUBLISHED' and immutable_unaccent(lower(p.name)) % nq.q
    union all
    select 'rental', r.id::text, r.slug, r.title, r.price::text || ' €', similarity(immutable_unaccent(lower(r.title)), nq.q) from public.rental_listings r, nq where r.status='PUBLISHED' and immutable_unaccent(lower(r.title)) % nq.q
    union all
    select 'promotion', pr.id::text, pr.slug, pr.title, pr.business_name, similarity(immutable_unaccent(lower(pr.title || ' ' || pr.business_name)), nq.q) from public.promotions pr, nq where pr.status='ACTIVE' and immutable_unaccent(lower(pr.title || ' ' || pr.business_name)) % nq.q
    union all
    select 'news', n.id, n.slug, n.title, n.category, similarity(immutable_unaccent(lower(n.title)), nq.q) from public.news n, nq where immutable_unaccent(lower(n.title)) % nq.q
    union all
    select 'beach', b.id, b.slug, b.name, 'Playa', similarity(immutable_unaccent(lower(b.name)), nq.q) from public.beaches b, nq where immutable_unaccent(lower(b.name)) % nq.q
    union all
    select 'stop', s.id, s.id, s.name, array_to_string(s.route_short_names, ', '), similarity(immutable_unaccent(lower(s.name)), nq.q) from public.transport_stops s, nq where immutable_unaccent(lower(s.name)) % nq.q
  ) x(entity_type, id, slug, title, subtitle, score)
  order by score desc limit max_rows
$$;

-- ----------------------------------------------------------------------------
-- Row Level Security
-- Lectura pública de contenido publicado; escrituras solo con service role
-- (servidor) salvo favoritos y perfiles del propio usuario.
-- ----------------------------------------------------------------------------
alter table public.sources enable row level security;
alter table public.source_sync_runs enable row level security;
alter table public.source_errors enable row level security;
alter table public.place_categories enable row level security;
alter table public.event_categories enable row level security;
alter table public.events enable row level security;
alter table public.businesses enable row level security;
alter table public.places enable row level security;
alter table public.business_claims enable row level security;
alter table public.news enable row level security;
alter table public.beaches enable row level security;
alter table public.weather_snapshots enable row level security;
alter table public.transport_agencies enable row level security;
alter table public.transport_routes enable row level security;
alter table public.transport_stops enable row level security;
alter table public.transport_trips enable row level security;
alter table public.transport_stop_times enable row level security;
alter table public.transport_calendar enable row level security;
alter table public.transport_calendar_dates enable row level security;
alter table public.transport_shapes enable row level security;
alter table public.transport_alerts enable row level security;
alter table public.rental_zones enable row level security;
alter table public.rental_listings enable row level security;
alter table public.rental_images enable row level security;
alter table public.rental_leads enable row level security;
alter table public.rental_reports enable row level security;
alter table public.rental_favorites enable row level security;
alter table public.rental_alerts enable row level security;
alter table public.promotions enable row level security;
alter table public.promotion_redemptions enable row level security;
alter table public.user_profiles enable row level security;
alter table public.admin_users enable row level security;
alter table public.user_favorites enable row level security;
alter table public.business_analytics enable row level security;
alter table public.featured_content enable row level security;

-- Lectura pública
create policy "public read sources" on public.sources for select using (true);
create policy "public read place_categories" on public.place_categories for select using (true);
create policy "public read event_categories" on public.event_categories for select using (true);
create policy "public read events" on public.events for select using (status = 'PUBLISHED');
create policy "public read places" on public.places for select using (status = 'PUBLISHED');
create policy "public read news" on public.news for select using (true);
create policy "public read beaches" on public.beaches for select using (true);
create policy "public read weather" on public.weather_snapshots for select using (true);
create policy "public read agencies" on public.transport_agencies for select using (true);
create policy "public read routes" on public.transport_routes for select using (true);
create policy "public read stops" on public.transport_stops for select using (true);
create policy "public read trips" on public.transport_trips for select using (true);
create policy "public read stop_times" on public.transport_stop_times for select using (true);
create policy "public read calendar" on public.transport_calendar for select using (true);
create policy "public read calendar_dates" on public.transport_calendar_dates for select using (true);
create policy "public read shapes" on public.transport_shapes for select using (true);
create policy "public read alerts" on public.transport_alerts for select using (true);
create policy "public read zones" on public.rental_zones for select using (true);
create policy "public read rentals" on public.rental_listings for select using (status = 'PUBLISHED' or owner_user_id = auth.uid());
create policy "public read rental_images" on public.rental_images for select using (
  exists (select 1 from public.rental_listings r where r.id = rental_listing_id and (r.status = 'PUBLISHED' or r.owner_user_id = auth.uid()))
);
create policy "public read promotions" on public.promotions for select using (status = 'ACTIVE');
create policy "public read featured" on public.featured_content for select using (true);

-- Datos del propio usuario
create policy "own profile" on public.user_profiles for all using (id = auth.uid()) with check (id = auth.uid());
create policy "own favorites" on public.user_favorites for all using (user_id = auth.uid()) with check (user_id = auth.uid());
create policy "own rental favorites" on public.rental_favorites for all using (user_id = auth.uid()) with check (user_id = auth.uid());
create policy "own leads read" on public.rental_leads for select using (
  exists (select 1 from public.rental_listings r where r.id = rental_listing_id and r.owner_user_id = auth.uid())
);
create policy "admins read admin_users" on public.admin_users for select using (user_id = auth.uid());

-- Storage: bucket público de imágenes de alquileres (subida solo desde servidor)
insert into storage.buckets (id, name, public) values ('rental-images', 'rental-images', true) on conflict (id) do nothing;
create policy "public read rental images" on storage.objects for select using (bucket_id = 'rental-images');
