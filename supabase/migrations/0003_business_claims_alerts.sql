-- Reclamaciones de fichas: nombre del negocio solicitado; índice de alertas de alquiler
alter table public.business_claims add column if not exists business_name text not null default '';
create index if not exists business_claims_status_idx on public.business_claims (status, created_at desc);
create index if not exists rental_alerts_active_idx on public.rental_alerts (active, zone_slug);
