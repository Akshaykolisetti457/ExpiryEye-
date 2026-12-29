-- Optional Supabase (PostgreSQL) schema for cloud deployment of ExpiryEye
-- The app ships with built-in zero-config SQLite persistence out of the box.

create table if not exists public.products (
  id text primary key,
  user_id uuid references auth.users(id) on delete cascade,
  name text not null,
  category text not null check (category in ('Grocery', 'Dairy', 'Medicine', 'Household', 'Beverages', 'Personal Care')),
  quantity numeric not null default 1 check (quantity > 0),
  unit text not null default 'pcs',
  mfg_date date,
  expiry_date date not null,
  batch_number text,
  estimated_value numeric not null default 0 check (estimated_value >= 0),
  status text not null default 'active' check (status in ('active', 'consumed', 'discarded')),
  status_changed_at timestamptz,
  notes text,
  image_url text,
  is_demo boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists idx_products_expiry_date on public.products (expiry_date);
create index if not exists idx_products_status on public.products (status);

create table if not exists public.settings (
  id integer primary key default 1,
  user_id uuid references auth.users(id) on delete cascade,
  currency text not null default 'USD',
  reminder_days jsonb not null default '[30, 7, 3, 1]'::jsonb,
  browser_notifications boolean not null default false,
  household_name text not null default 'My Household',
  updated_at timestamptz not null default now()
);

-- Enable Row Level Security when connecting to Supabase Auth
alter table public.products enable row level security;
alter table public.settings enable row level security;

create policy "Users manage own products"
  on public.products for all
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

create policy "Users manage own settings"
  on public.settings for all
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);
