-- =====================================================================================
-- Tu Temporada Colombia · cuentas de clientes (Supabase)
-- Pega todo este archivo en Supabase → SQL Editor → New query → Run. Se puede volver a
-- ejecutar sin perder datos. Guía completa: docs/CUENTAS.md
--
-- Las contraseñas NO van en estas tablas: las guarda Supabase Auth (auth.users), cifradas.
-- Reglas de seguridad (RLS): cada cliente solo puede ver y cambiar su propio perfil y ver y
-- crear sus propios pedidos. El estado de un pedido solo lo cambia la tienda desde el panel.
-- =====================================================================================

-- ---------- Perfiles: datos personales y dirección de entrega ----------
create table if not exists public.profiles (
  id              uuid primary key references auth.users (id) on delete cascade,
  first_name      text check (char_length(first_name) <= 80),
  last_name       text check (char_length(last_name) <= 80),
  phone           text check (char_length(phone) <= 20),
  address         text check (char_length(address) <= 200),
  neighborhood    text check (char_length(neighborhood) <= 100),
  city            text check (char_length(city) <= 100),
  department      text check (char_length(department) <= 100),
  delivery_notes  text check (char_length(delivery_notes) <= 300),
  created_at      timestamptz not null default now(),
  updated_at      timestamptz not null default now()
);

alter table public.profiles enable row level security;

drop policy if exists "profiles: ver el propio" on public.profiles;
create policy "profiles: ver el propio" on public.profiles
  for select to authenticated using ((select auth.uid()) = id);

drop policy if exists "profiles: crear el propio" on public.profiles;
create policy "profiles: crear el propio" on public.profiles
  for insert to authenticated with check ((select auth.uid()) = id);

drop policy if exists "profiles: actualizar el propio" on public.profiles;
create policy "profiles: actualizar el propio" on public.profiles
  for update to authenticated using ((select auth.uid()) = id) with check ((select auth.uid()) = id);

grant select, insert, update on public.profiles to authenticated;

-- Fecha de la última actualización del perfil
create or replace function public.touch_updated_at() returns trigger
language plpgsql set search_path = '' as $$
begin
  new.updated_at := now();
  return new;
end;
$$;
drop trigger if exists profiles_updated_at on public.profiles;
create trigger profiles_updated_at before update on public.profiles
  for each row execute function public.touch_updated_at();

-- Al registrarse, el perfil se crea con el nombre y el celular del formulario de registro
create or replace function public.handle_new_user() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  insert into public.profiles (id, first_name, last_name, phone)
  values (
    new.id,
    left(new.raw_user_meta_data ->> 'first_name', 80),
    left(new.raw_user_meta_data ->> 'last_name', 80),
    left(new.raw_user_meta_data ->> 'phone', 20)
  )
  on conflict (id) do nothing;
  return new;
end;
$$;
drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created after insert on auth.users
  for each row execute function public.handle_new_user();

-- ---------- Pedidos: los que el cliente envía por WhatsApp con su sesión iniciada ----------
create table if not exists public.orders (
  id          bigint generated always as identity primary key,
  user_id     uuid not null default auth.uid() references auth.users (id) on delete cascade,
  created_at  timestamptz not null default now(),
  -- enviado → confirmado → en_camino → entregado (o cancelado). Lo cambia la tienda.
  status      text not null default 'enviado'
              check (status in ('enviado', 'confirmado', 'en_camino', 'entregado', 'cancelado')),
  items       jsonb not null check (jsonb_typeof(items) = 'array' and jsonb_array_length(items) between 1 and 100),
  total       integer not null default 0 check (total >= 0),
  customer    jsonb,   -- nombre, teléfono, ciudad y dirección que el cliente escribió en el pedido
  notes       text check (char_length(notes) <= 1000),
  lang        text check (lang in ('es', 'en'))
);
create index if not exists orders_user_created on public.orders (user_id, created_at desc);

alter table public.orders enable row level security;

drop policy if exists "orders: ver los propios" on public.orders;
create policy "orders: ver los propios" on public.orders
  for select to authenticated using ((select auth.uid()) = user_id);

drop policy if exists "orders: crear los propios" on public.orders;
create policy "orders: crear los propios" on public.orders
  for insert to authenticated with check ((select auth.uid()) = user_id and status = 'enviado');

-- Sin reglas de update ni delete para clientes: el estado lo cambia la tienda en el panel.
grant select, insert on public.orders to authenticated;
