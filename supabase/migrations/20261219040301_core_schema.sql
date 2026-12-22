-- Core tables for the multi-tenant cafeteria ordering pilot.
-- One row in `cafeterias` per shop; everything else hangs off cafeteria_id.

-- Helpers that must never be reachable through the Data API live here.
create schema private;

create type public.order_status as enum (
  'new', 'accepted', 'rejected', 'out_for_delivery', 'delivered'
);
create type public.order_source as enum ('link', 'phone');

create table public.cafeterias (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique check (slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$'),
  name text not null check (length(name) between 1 and 80),
  logo_url text,
  -- Shown as "Call the cafeteria" on the customer status page.
  phone text,
  delivery_minutes_min int not null default 20 check (delivery_minutes_min > 0),
  delivery_minutes_max int not null default 30,
  default_staff_lang text not null default 'en',
  customer_langs text[] not null default '{en,ar}',
  is_open boolean not null default true,
  created_at timestamptz not null default now(),
  check (delivery_minutes_max >= delivery_minutes_min)
);

-- category and name are per-language maps, e.g. {"en": "Karak Chai", "ar": "..."}.
-- English is required and is the fallback for any missing language.
create table public.menu_items (
  id uuid primary key default gen_random_uuid(),
  cafeteria_id uuid not null references public.cafeterias on delete cascade,
  category jsonb not null check (category ? 'en'),
  name jsonb not null check (name ? 'en'),
  price_aed numeric(8, 2) not null check (price_aed >= 0),
  photo_url text,
  is_available boolean not null default true,
  sort_order int not null default 0,
  created_at timestamptz not null default now()
);
create index menu_items_cafeteria_idx on public.menu_items (cafeteria_id, sort_order);

-- Phones are stored normalised to the local UAE form: 05XXXXXXXX or 0XXXXXXXX.
create table public.customers (
  id uuid primary key default gen_random_uuid(),
  cafeteria_id uuid not null references public.cafeterias on delete cascade,
  phone text not null check (phone ~ '^0[0-9]{8,9}$'),
  name text check (length(name) <= 80),
  building_flat text check (length(building_flat) <= 120),
  lat double precision check (lat between -90 and 90),
  lng double precision check (lng between -180 and 180),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (cafeteria_id, phone)
);

create table public.orders (
  id uuid primary key default gen_random_uuid(),
  cafeteria_id uuid not null references public.cafeterias on delete cascade,
  -- Counter number, restarts at 1 every day (Asia/Dubai). Set by trigger.
  short_number int not null,
  order_date date not null,
  -- Unguessable handle the customer uses to read their own order.
  token text not null unique
    default replace(gen_random_uuid()::text, '-', '') || replace(gen_random_uuid()::text, '-', ''),
  source public.order_source not null,
  status public.order_status not null default 'new',
  customer_id uuid references public.customers on delete set null,
  -- Snapshots, so the order stays readable if the customer record changes.
  customer_name text,
  customer_phone text not null,
  building_flat text not null check (length(building_flat) between 1 and 120),
  lat double precision check (lat between -90 and 90),
  lng double precision check (lng between -180 and 180),
  total_aed numeric(8, 2) not null check (total_aed >= 0),
  payment text not null default 'cash' check (payment = 'cash'),
  created_at timestamptz not null default now(),
  accepted_at timestamptz,
  rejected_at timestamptz,
  out_for_delivery_at timestamptz,
  delivered_at timestamptz,
  unique (cafeteria_id, order_date, short_number)
);
create index orders_board_idx on public.orders (cafeteria_id, status);
create index orders_created_idx on public.orders (cafeteria_id, created_at);
create index orders_customer_idx on public.orders (customer_id, created_at);

create table public.order_items (
  id bigint generated always as identity primary key,
  order_id uuid not null references public.orders on delete cascade,
  menu_item_id uuid references public.menu_items on delete set null,
  -- Name snapshot (all languages) so history survives menu edits.
  name jsonb not null,
  qty int not null check (qty between 1 and 20),
  unit_price_aed numeric(8, 2) not null check (unit_price_aed >= 0)
);
create index order_items_order_idx on public.order_items (order_id);

-- One cafeteria per staff login.
create table public.staff_users (
  user_id uuid primary key references auth.users on delete cascade,
  cafeteria_id uuid not null references public.cafeterias on delete cascade,
  created_at timestamptz not null default now()
);
create index staff_users_cafeteria_idx on public.staff_users (cafeteria_id);

-- Per-cafeteria, per-day counter behind orders.short_number.
create table private.order_counters (
  cafeteria_id uuid not null references public.cafeterias on delete cascade,
  order_date date not null,
  last_number int not null,
  primary key (cafeteria_id, order_date)
);
