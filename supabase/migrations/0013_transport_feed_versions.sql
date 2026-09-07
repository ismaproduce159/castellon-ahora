-- Versión (hash) de cada feed GTFS cargado: si el zip no cambia, no se reescriben ~1 M de horas de paso cada día
create table if not exists public.transport_feed_versions (
  feed_id text primary key,
  hash text not null,
  routes int not null default 0,
  stops int not null default 0,
  trips int not null default 0,
  stop_times int not null default 0,
  updated_at timestamptz not null default now()
);
alter table public.transport_feed_versions enable row level security;
create policy "public read feed versions" on public.transport_feed_versions for select using (true);
