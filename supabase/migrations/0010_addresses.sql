-- Direcciones oficiales del Catastro (INSPIRE Addresses) para autocompletar «mi dirección»
create table if not exists public.streets (
  id text primary key,
  name text not null,
  search text not null,
  postcodes text[] not null default '{}',
  addresses int not null default 0,
  latitude double precision not null,
  longitude double precision not null,
  source_id text not null default 'catastro_addresses'
);
create index if not exists streets_search_trgm on public.streets using gin (search gin_trgm_ops);

create table if not exists public.addresses (
  id text primary key,
  street_id text not null references public.streets(id) on delete cascade,
  street text not null,
  street_search text not null,
  number text not null,
  postcode text,
  latitude double precision not null,
  longitude double precision not null,
  geom geography(Point, 4326) generated always as (ST_SetSRID(ST_MakePoint(longitude, latitude), 4326)::geography) stored,
  source_id text not null default 'catastro_addresses'
);
create index if not exists addresses_street_number on public.addresses (street_id, number);
create index if not exists addresses_geom_idx on public.addresses using gist (geom);

alter table public.streets enable row level security;
alter table public.addresses enable row level security;
create policy "public read streets" on public.streets for select using (true);
create policy "public read addresses" on public.addresses for select using (true);

-- Sugerencias: calles por similitud/prefijo de palabra y, si hay número, direcciones exactas
create or replace function public.suggest_streets(q text, max_rows int default 6)
returns table (id text, name text, postcodes text[], addresses int, latitude double precision, longitude double precision, score real)
language sql stable as $$
  select s.id, s.name, s.postcodes, s.addresses, s.latitude, s.longitude,
    greatest(similarity(s.search, q), case when s.search like q || '%' then 1.0 when s.search like '% ' || q || '%' then 0.9 when s.search like '%' || q || '%' then 0.7 else 0 end)::real as score
  from public.streets s
  where s.search like '%' || q || '%' or s.search % q
  order by score desc, s.addresses desc
  limit max_rows
$$;

insert into public.sources (id, name, owner, url, kind, licence, attribution, frequency_minutes, restrictions, enabled, last_reviewed) values
  ('catastro_addresses','Catastro — Direcciones INSPIRE (Castelló de la Plana)','Dirección General del Catastro (Ministerio de Hacienda)','https://www.catastro.hacienda.gob.es/INSPIRE/Addresses/12/ES.SDGC.AD.atom_12.xml','open_data','Uso libre citando a la D. G. del Catastro como autor y propietario','Direcciones: © Dirección General del Catastro',10080,'Descarga semanal del zip municipal (≈1,2 MB); coordenadas EPSG:25830',true,'2026-09-06')
on conflict (id) do update set name = excluded.name, licence = excluded.licence, attribution = excluded.attribution;
