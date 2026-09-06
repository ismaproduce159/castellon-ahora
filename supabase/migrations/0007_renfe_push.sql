insert into public.sources (id, name, owner, url, kind, licence, attribution, frequency_minutes, restrictions, enabled, last_reviewed) values
  ('gtfs_renfe','Renfe — GTFS Cercanías (C6 València–Castelló)','Renfe Viajeros','https://data.renfe.com/dataset/horarios-cercanias','gtfs','Datos abiertos Renfe','Fuente: Renfe',1440,'Zip ~16 MB diario',true,'2026-09-06')
on conflict (id) do update set name = excluded.name, url = excluded.url;

-- Web push (§80): suscripciones por navegador; el usuario puede darse de baja en cualquier momento
create table if not exists public.push_subscriptions (
  id uuid primary key default gen_random_uuid(),
  endpoint text not null unique,
  p256dh text not null,
  auth text not null,
  user_id uuid references auth.users(id) on delete cascade,
  topics text[] not null default '{}',
  created_at timestamptz not null default now(),
  last_used_at timestamptz
);
alter table public.push_subscriptions enable row level security;
create policy "own push subscriptions" on public.push_subscriptions for select using (user_id = auth.uid());
