-- FarmIQ database schema (Supabase / PostgreSQL)
--
-- Run this in Supabase Dashboard → SQL Editor, or with psql against
-- your project database. It creates the two tables the FastAPI backend
-- reads and writes. Auth is handled by Supabase Auth; user ids stored
-- in farmer_id / customer_id are Supabase Auth user UUIDs.

create table if not exists products (
  id bigserial primary key,
  name text not null,
  price numeric not null check (price > 0),
  location text not null,
  category text not null,
  farming_method text not null,
  harvest_date date not null,
  farmer_id uuid,
  created_at timestamptz not null default now()
);

create table if not exists orders (
  id bigserial primary key,
  product_id bigint not null references products (id) on delete cascade,
  customer_id uuid not null,
  status text not null default 'pending'
    check (status in ('pending', 'accepted', 'rejected')),
  created_at timestamptz not null default now()
);

create index if not exists products_farmer_id_idx on products (farmer_id);
create index if not exists orders_product_id_idx on orders (product_id);
create index if not exists orders_customer_id_idx on orders (customer_id);
