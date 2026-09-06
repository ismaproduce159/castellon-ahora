-- Favoritos sincronizados: metadatos para listar sin consultar cada entidad
alter table public.user_favorites add column if not exists meta jsonb;

-- Facturación (preparado; sin cobros activos)
create table if not exists public.billing_events (
  id text primary key,                 -- id del evento del proveedor (idempotencia)
  provider text not null,
  type text not null,
  business_id uuid references public.businesses(id),
  product text,
  amount_cents int,
  currency text,
  payload jsonb,
  created_at timestamptz not null default now()
);
alter table public.billing_events enable row level security;
alter table public.businesses add column if not exists plan_expires_at timestamptz;
