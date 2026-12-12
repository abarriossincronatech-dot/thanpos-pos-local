-- ThanPos · Supabase schema (PostgreSQL + RLS + Realtime)
-- Ejecutar en Supabase SQL Editor. Idempotente: se puede volver a correr.

create extension if not exists pgcrypto;

-- ---------- Helpers ----------
create or replace function public.current_tenant_id()
returns uuid language sql stable as $$
  select nullif(current_setting('request.jwt.claims', true)::jsonb ->> 'tenant_id', '')::uuid;
$$;

create or replace function public.is_superadmin()
returns boolean language sql stable as $$
  select coalesce(
    (current_setting('request.jwt.claims', true)::jsonb -> 'app_metadata' ->> 'role') = 'superadmin',
    false
  ) or coalesce(
    (current_setting('request.jwt.claims', true)::jsonb ->> 'email') = 'abarrios.sincronatech@gmail.com',
    false
  );
$$;

create or replace function public.touch_updated_at()
returns trigger language plpgsql as $$
begin new.updated_at = now(); return new; end;
$$;

-- ---------- Tables ----------
create table if not exists public.tenants (
  id uuid primary key default gen_random_uuid(),
  nombre text not null,
  rif text,
  estado text not null default 'active' check (estado in ('active','past_due','suspended')),
  plan text default 'basico',
  limite_dispositivos int default 3,
  created_at timestamptz default now(),
  updated_at timestamptz default now()
);

create table if not exists public.tenant_devices (
  id uuid primary key default gen_random_uuid(),
  tenant_id uuid not null references public.tenants(id) on delete cascade,
  device_id text not null,
  tipo text not null default 'web' check (tipo in ('pc','movil','web','tablet')),
  navegador text,
  ultima_actividad timestamptz default now(),
  activo boolean default true,
  unique (tenant_id, device_id)
);

create table if not exists public.users (
  id uuid primary key default gen_random_uuid(),
  tenant_id uuid not null references public.tenants(id) on delete cascade,
  auth_user_id uuid references auth.users(id) on delete set null,
  nombre text not null,
  pin_hash text,
  rol text not null default 'cajero' check (rol in ('cajero','admin','superadmin')),
  activo boolean default true,
  created_at timestamptz default now()
);

create table if not exists public.products (
  id uuid primary key default gen_random_uuid(),
  tenant_id uuid not null references public.tenants(id) on delete cascade,
  nombre text not null,
  codigo text,
  categoria text default 'Abarrotes',
  costo_usd numeric(14,4) default 0,
  margen numeric(8,2) default 0,
  precio_usd numeric(14,4) default 0,
  unidad text default 'un',
  stock numeric(14,3) default 0,
  tipo_fiscal text not null default 'G' check (tipo_fiscal in ('G','E')),
  imagen_url text,
  activo boolean default true,
  updated_at timestamptz default now()
);
create index if not exists products_tenant_idx on public.products(tenant_id, nombre);

create table if not exists public.sales (
  id uuid primary key default gen_random_uuid(),
  tenant_id uuid not null references public.tenants(id) on delete cascade,
  correlativo text not null,
  fecha timestamptz not null default now(),
  usuario_id uuid,
  cliente_id uuid,
  tasa_usada numeric(18,6) not null,
  subtotal_bs numeric(18,2) not null default 0,
  exento_bs numeric(18,2) not null default 0,
  base_g_bs numeric(18,2) not null default 0,
  iva_bs numeric(18,2) not null default 0,
  total_bs numeric(18,2) not null default 0,
  cambio_bs numeric(18,2) default 0,
  estado text default 'Cobrada',
  idempotency_key text,
  created_at timestamptz default now(),
  unique (tenant_id, correlativo),
  unique (tenant_id, idempotency_key)
);
create index if not exists sales_tenant_fecha_idx on public.sales(tenant_id, fecha desc);

create table if not exists public.sale_items (
  id uuid primary key default gen_random_uuid(),
  sale_id uuid not null references public.sales(id) on delete cascade,
  tenant_id uuid not null references public.tenants(id) on delete cascade,
  nombre text not null,
  qty numeric(14,3) not null,
  unidad text default 'un',
  precio_bs numeric(18,2) not null,
  tipo_fiscal text not null check (tipo_fiscal in ('G','E')),
  total_bs numeric(18,2) not null
);
create index if not exists sale_items_sale_idx on public.sale_items(sale_id);

create table if not exists public.invoice_settings (
  tenant_id uuid primary key references public.tenants(id) on delete cascade,
  razon_social text default 'Bodega',
  rif text,
  direccion text,
  pie text default 'Gracias por su compra',
  papel text default '58mm' check (papel in ('58mm','80mm','hoja')),
  campos jsonb default '{"rif":true,"direccion":true,"cajero":true,"cliente":false,"fiscal":true,"desglose":true,"cambio":true}'::jsonb,
  colors jsonb default '{"accent":"#4d7cff"}'::jsonb,
  updated_at timestamptz default now()
);

create table if not exists public.admin_actions (
  id uuid primary key default gen_random_uuid(),
  superadmin_id uuid references auth.users(id) on delete set null,
  tenant_id uuid references public.tenants(id) on delete set null,
  accion text not null,
  motivo text,
  created_at timestamptz default now()
);

-- ---------- Realtime ----------
do $$ begin
  alter publication supabase_realtime add table public.tenants;
exception when duplicate_object then null; end $$;
do $$ begin
  alter publication supabase_realtime add table public.tenant_devices;
exception when duplicate_object then null; end $$;
do $$ begin
  alter publication supabase_realtime add table public.sales;
exception when duplicate_object then null; end $$;
do $$ begin
  alter publication supabase_realtime add table public.products;
exception when duplicate_object then null; end $$;

-- ---------- Suspensión: bloquear escrituras ----------
create or replace function public.block_if_suspended()
returns trigger language plpgsql as $$
declare st text;
begin
  select estado into st from public.tenants where id = new.tenant_id;
  if st = 'suspended' then
    raise exception 'Negocio suspendido: no se permiten escrituras POS';
  end if;
  return new;
end;
$$;

drop trigger if exists sales_block_suspended on public.sales;
create trigger sales_block_suspended before insert or update on public.sales
  for each row execute function public.block_if_suspended();
drop trigger if exists sale_items_block_suspended on public.sale_items;
create trigger sale_items_block_suspended before insert or update on public.sale_items
  for each row execute function public.block_if_suspended();
drop trigger if exists products_block_suspended on public.products;
create trigger products_block_suspended before insert or update on public.products
  for each row execute function public.block_if_suspended();

-- ---------- RLS ----------
alter table public.tenants enable row level security;
alter table public.tenant_devices enable row level security;
alter table public.users enable row level security;
alter table public.products enable row level security;
alter table public.sales enable row level security;
alter table public.sale_items enable row level security;
alter table public.invoice_settings enable row level security;
alter table public.admin_actions enable row level security;

drop policy if exists tenants_read on public.tenants;
create policy tenants_read on public.tenants for select
  using (id = public.current_tenant_id() or public.is_superadmin());

drop policy if exists tenants_super_update on public.tenants;
create policy tenants_super_update on public.tenants for update
  using (public.is_superadmin()) with check (public.is_superadmin());

drop policy if exists devices_all on public.tenant_devices;
create policy devices_all on public.tenant_devices for all
  using (tenant_id = public.current_tenant_id() or public.is_superadmin())
  with check (tenant_id = public.current_tenant_id() or public.is_superadmin());

drop policy if exists users_all on public.users;
create policy users_all on public.users for all
  using (tenant_id = public.current_tenant_id() or public.is_superadmin())
  with check (tenant_id = public.current_tenant_id() or public.is_superadmin());

drop policy if exists products_all on public.products;
create policy products_all on public.products for all
  using (tenant_id = public.current_tenant_id() or public.is_superadmin())
  with check (tenant_id = public.current_tenant_id() or public.is_superadmin());

drop policy if exists sales_all on public.sales;
create policy sales_all on public.sales for all
  using (tenant_id = public.current_tenant_id() or public.is_superadmin())
  with check (tenant_id = public.current_tenant_id() or public.is_superadmin());

drop policy if exists sale_items_all on public.sale_items;
create policy sale_items_all on public.sale_items for all
  using (tenant_id = public.current_tenant_id() or public.is_superadmin())
  with check (tenant_id = public.current_tenant_id() or public.is_superadmin());

drop policy if exists invoice_all on public.invoice_settings;
create policy invoice_all on public.invoice_settings for all
  using (tenant_id = public.current_tenant_id() or public.is_superadmin())
  with check (tenant_id = public.current_tenant_id() or public.is_superadmin());

drop policy if exists admin_actions_super on public.admin_actions;
create policy admin_actions_super on public.admin_actions for all
  using (public.is_superadmin()) with check (public.is_superadmin());

-- ---------- Tenant inicial (negocio actual) ----------
insert into public.tenants (id, nombre, rif, estado)
values ('00000000-0000-4000-8000-000000000001', 'Bodega La Esquina', 'V-12345678-9', 'active')
on conflict (id) do nothing;
insert into public.invoice_settings (tenant_id, razon_social, rif, direccion)
values ('00000000-0000-4000-8000-000000000001', 'Bodega La Esquina', 'V-12345678-9', 'Calle Principal, Caracas')
on conflict (tenant_id) do nothing;


-- Respaldo completo POS por tenant (usado por boton Respaldo nube)
create table if not exists public.pos_backups (
  tenant_id uuid primary key references public.tenants(id) on delete cascade,
  payload jsonb not null,
  device_id text,
  updated_at timestamptz not null default now()
);
alter table public.pos_backups enable row level security;
