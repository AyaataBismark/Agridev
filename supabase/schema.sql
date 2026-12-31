-- =============================================================================
-- AGRIDEV — PostgreSQL / Supabase Schema
-- Zero-Cost Agricultural Supply-Chain, Post-Harvest Waste Interception &
-- Multi-Modal Global Doorstep Logistics Platform (Earth Prize 2027)
-- =============================================================================

create extension if not exists "pgcrypto";

-- -----------------------------------------------------------------------------
-- 1. listings (Produce batches with perishability countdown & rescue-tier logic)
-- -----------------------------------------------------------------------------
create table if not exists public.listings (
  id uuid primary key default gen_random_uuid(),
  batch_code text unique not null,
  crop_name text not null,
  crop_key text not null check (crop_key in ('tomatoes','garden_eggs','plantains','mangoes','pineapples','onions','peppers')),
  grade text not null check (grade in ('Grade-A','Grade-B','Grade-C')),
  market_location text not null,
  origin_region text not null,
  farmer_name text not null,
  weight_kg numeric(10,2) not null check (weight_kg > 0),
  crate_count integer not null default 1 check (crate_count > 0),
  base_price_ghs numeric(10,2) not null check (base_price_ghs >= 0),
  rescue_discount_pct numeric(5,2) not null default 30,
  harvested_at timestamptz not null default now(),
  shelf_life_total_hours numeric(8,2) not null check (shelf_life_total_hours > 0),
  shelf_life_remaining_hours numeric(8,2) generated always as (
    greatest(0, shelf_life_total_hours - extract(epoch from (now() - harvested_at)) / 3600.0)
  ) stored,
  export_reject_split boolean not null default false,
  status text not null default 'fresh' check (status in ('fresh','rescue_tier','rescued','diverted','sold')),
  ghana_post_gps text,
  created_at timestamptz not null default now()
);

create index if not exists idx_listings_status on public.listings(status);
create index if not exists idx_listings_grade on public.listings(grade);
create index if not exists idx_listings_market on public.listings(market_location);

-- -----------------------------------------------------------------------------
-- 2. shipments (Multi-modal Road / Sea / Air global doorstep tracking)
-- -----------------------------------------------------------------------------
create table if not exists public.shipments (
  id uuid primary key default gen_random_uuid(),
  tracking_code text unique not null,
  mode text not null check (mode in ('Road','Sea','Air')),
  cargo_title text not null,
  cargo_weight_kg numeric(10,2) not null check (cargo_weight_kg > 0),
  origin_name text not null,
  destination_name text not null,
  destination_postal_code text not null,
  current_segment text not null,
  next_waypoint text not null,
  eta_hours numeric(8,2) not null,
  remaining_shelf_life_hours numeric(8,2) not null,
  speed_kmh numeric(8,2) not null default 0,
  distance_total_km numeric(10,2) not null,
  distance_completed_km numeric(10,2) not null default 0,
  carbon_intensity_kg_co2e_per_tkm numeric(8,4) not null,
  stage_index integer not null default 0 check (stage_index between 0 and 4),
  progress_pct numeric(5,2) not null default 0 check (progress_pct between 0 and 100),
  status text not null default 'in_transit' check (status in ('pending','in_transit','at_risk','diverted','delivered')),
  landmark_note text,
  created_at timestamptz not null default now()
);

-- -----------------------------------------------------------------------------
-- 3. shipment_waypoints (Ordered GPS/corridor waypoints & USSD check-ins)
-- -----------------------------------------------------------------------------
create table if not exists public.shipment_waypoints (
  id uuid primary key default gen_random_uuid(),
  shipment_id uuid not null references public.shipments(id) on delete cascade,
  seq_order integer not null,
  code text not null,
  label text not null,
  latitude numeric(9,6) not null,
  longitude numeric(9,6) not null,
  checked_in_at timestamptz,
  checkin_source text check (checkin_source in ('gps','ussd','manual')),
  unique (shipment_id, seq_order)
);

-- -----------------------------------------------------------------------------
-- 4. impact_ledger (Verifiable environmental & methane offset ledger)
-- -----------------------------------------------------------------------------
create table if not exists public.impact_ledger (
  id uuid primary key default gen_random_uuid(),
  receipt_code text unique not null,
  event_type text not null check (event_type in ('rescue_deal','mid_route_divert','grade_c_circular','milk_run_bundle','flash_bid')),
  listing_id uuid references public.listings(id) on delete set null,
  shipment_id uuid references public.shipments(id) on delete set null,
  crop_name text not null,
  destination text not null,
  food_diverted_kg numeric(10,2) not null,
  co2e_prevented_kg numeric(10,2) not null,
  water_saved_liters numeric(12,2) not null,
  revenue_protected_ghs numeric(12,2) not null,
  recorded_by_role text not null default 'Trader',
  created_at timestamptz not null default now()
);

-- -----------------------------------------------------------------------------
-- 5. cooperative_pools (Virtual truckload manifests & milk-run bundles)
-- -----------------------------------------------------------------------------
create table if not exists public.cooperative_pools (
  id uuid primary key default gen_random_uuid(),
  pool_code text unique not null,
  title text not null,
  pool_type text not null check (pool_type in ('truckload','milk_run')),
  corridor text not null,
  crop_name text not null,
  crates_filled integer not null default 0,
  crates_target integer not null check (crates_target > 0),
  pickup_window text not null,
  radius_km numeric(5,2) not null default 2.0,
  contributor_count integer not null default 1,
  status text not null default 'open' check (status in ('open','dispatched','completed')),
  created_at timestamptz not null default now()
);

-- -----------------------------------------------------------------------------
-- 6. circular_credits (Grade-C BSF/Compost handover credit wallet)
-- -----------------------------------------------------------------------------
create table if not exists public.circular_credits (
  id uuid primary key default gen_random_uuid(),
  wallet_owner text not null,
  entry_type text not null check (entry_type in ('earn','redeem')),
  points integer not null,
  description text not null,
  partner_facility text,
  created_at timestamptz not null default now()
);

-- -----------------------------------------------------------------------------
-- 7. backhaul_loads (North-South empty ventilated crate return pooling)
-- -----------------------------------------------------------------------------
create table if not exists public.backhaul_loads (
  id uuid primary key default gen_random_uuid(),
  carrier_name text not null,
  route text not null default 'Accra -> Tamale',
  departure_window text not null,
  crate_capacity integer not null,
  crates_reserved integer not null default 0,
  discount_pct integer not null default 40,
  status text not null default 'open' check (status in ('open','full','in_transit')),
  created_at timestamptz not null default now()
);

-- -----------------------------------------------------------------------------
-- 8. Row Level Security — HARDENED (see supabase/hardening.sql for full migration)
-- Never leave permissive `using (true)` / `with check (true)` policies enabled.
-- -----------------------------------------------------------------------------
create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  email text not null,
  full_name text,
  role text not null default 'trader' check (role in ('farmer','driver','trader','buyer','admin')),
  mfa_verified_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.admin_audit_log (
  id uuid primary key default gen_random_uuid(),
  admin_id text not null,
  action text not null,
  target_id text not null,
  ip text not null,
  metadata jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now()
);

create table if not exists public.offline_action_log (
  id uuid primary key default gen_random_uuid(),
  action_id text not null,
  owner_id uuid not null references auth.users(id) on delete cascade,
  action_type text not null,
  summary text not null,
  action_timestamp text not null,
  payload jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now(),
  unique (owner_id, action_id)
);

create or replace function public.is_admin()
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1 from public.profiles where id = auth.uid() and role = 'admin'
  );
$$;

alter table public.profiles enable row level security;
alter table public.admin_audit_log enable row level security;
alter table public.offline_action_log enable row level security;
alter table public.listings enable row level security;
alter table public.shipments enable row level security;
alter table public.shipment_waypoints enable row level security;
alter table public.impact_ledger enable row level security;
alter table public.cooperative_pools enable row level security;
alter table public.circular_credits enable row level security;
alter table public.backhaul_loads enable row level security;

create policy "profiles_select_self_or_admin" on public.profiles
  for select using (auth.uid() = id or public.is_admin());
create policy "profiles_insert_self" on public.profiles
  for insert with check (auth.uid() = id and role <> 'admin');
create policy "profiles_update_self" on public.profiles
  for update using (auth.uid() = id and role <> 'admin')
  with check (auth.uid() = id and role <> 'admin');
create policy "audit_admin_read_only" on public.admin_audit_log
  for select using (public.is_admin());
create policy "offline_actions_owner_insert" on public.offline_action_log
  for insert with check (auth.uid() = owner_id);
create policy "offline_actions_owner_read" on public.offline_action_log
  for select using (auth.uid() = owner_id or public.is_admin());
create policy "listings_select_authenticated" on public.listings
  for select using (auth.role() = 'authenticated');
create policy "listings_write_admin_only" on public.listings
  for all using (public.is_admin()) with check (public.is_admin());
create policy "shipments_select_authenticated" on public.shipments
  for select using (auth.role() = 'authenticated');
create policy "shipments_write_admin_only" on public.shipments
  for all using (public.is_admin()) with check (public.is_admin());
create policy "waypoints_select_authenticated" on public.shipment_waypoints
  for select using (auth.role() = 'authenticated');
create policy "waypoints_write_admin_only" on public.shipment_waypoints
  for all using (public.is_admin()) with check (public.is_admin());
-- Ledger tables: read-only for admins; ALL mutations strictly via server service_role
create policy "impact_ledger_admin_read_only" on public.impact_ledger
  for select using (public.is_admin());
create policy "circular_credits_admin_read_only" on public.circular_credits
  for select using (public.is_admin());
create policy "pools_select_authenticated" on public.cooperative_pools
  for select using (auth.role() = 'authenticated');
create policy "pools_write_admin_only" on public.cooperative_pools
  for all using (public.is_admin()) with check (public.is_admin());
create policy "backhaul_select_authenticated" on public.backhaul_loads
  for select using (auth.role() = 'authenticated');
create policy "backhaul_write_admin_only" on public.backhaul_loads
  for all using (public.is_admin()) with check (public.is_admin());

-- -----------------------------------------------------------------------------
-- 9. Minimal Seed Data
-- -----------------------------------------------------------------------------
insert into public.listings (batch_code, crop_name, crop_key, grade, market_location, origin_region, farmer_name, weight_kg, crate_count, base_price_ghs, harvested_at, shelf_life_total_hours, export_reject_split, status, ghana_post_gps)
values
  ('AG-B101', 'Tomatoes', 'tomatoes', 'Grade-B', 'Madina Market', 'Upper East (Navrongo)', 'Ama Mensah', 180, 9, 950, now() - interval '58 hours', 72, false, 'rescue_tier', 'GM-045-8921'),
  ('AG-B102', 'Garden Eggs', 'garden_eggs', 'Grade-B', 'Agbogbloshie', 'Northern (Tamale)', 'Kwame Fuseini', 120, 6, 640, now() - interval '49 hours', 64, false, 'rescue_tier', 'GA-184-3320'),
  ('AG-B103', 'Plantains', 'plantains', 'Grade-A', 'Kumasi Central', 'Ashanti (Mampong)', 'Akua Boateng', 350, 14, 1820, now() - interval '18 hours', 144, false, 'fresh', 'AK-039-5028'),
  ('AG-B104', 'Mangoes', 'mangoes', 'Grade-A', 'Tema Export Packhouse', 'Eastern (Somanya)', 'Kofi Osei', 420, 21, 3150, now() - interval '36 hours', 120, true, 'fresh', 'GT-028-4419'),
  ('AG-B105', 'Pineapples', 'pineapples', 'Grade-C', 'Madina Market', 'Central (Abakrampa)', 'Esi Takyi', 140, 7, 520, now() - interval '82 hours', 96, false, 'rescue_tier', 'GM-049-1127')
on conflict (batch_code) do nothing;

insert into public.cooperative_pools (pool_code, title, pool_type, corridor, crop_name, crates_filled, crates_target, pickup_window, radius_km, contributor_count, status)
values
  ('PL-204', 'Navrongo-Tamale Tomato Express', 'truckload', 'Tamale -> Kumasi -> Accra', 'Tomatoes', 14, 20, 'Today 17:30 GMT', 12.0, 5, 'open'),
  ('PL-205', 'East Legon Hostel Milk-Run', 'milk_run', 'Madina -> East Legon -> Shiashie', 'Mixed Produce', 9, 12, 'Next 15-min window', 2.0, 6, 'open')
on conflict (pool_code) do nothing;

insert into public.circular_credits (wallet_owner, entry_type, points, description, partner_facility)
values
  ('Madina Traders Collective', 'earn', 150, 'Diverted 85 kg bruised tomatoes to BSF larvae unit', 'BioLoop Accra BSF Farm'),
  ('Madina Traders Collective', 'earn', 100, 'Compost handover verified at Legon urban farm', 'UG Urban Compost Hub')
on conflict do nothing;
