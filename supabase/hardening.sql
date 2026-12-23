-- =============================================================================
-- AGRIDEV — Supabase Security Hardening Migration (RLS + Roles + Audit Log)
-- Run this in Supabase SQL Editor on existing projects created from schema.sql.
-- =============================================================================

-- 1. Trusted server-side profiles table (NEVER let clients modify `role`)
create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  email text not null,
  full_name text,
  role text not null default 'trader' check (role in ('farmer','driver','trader','buyer','admin')),
  mfa_verified_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- Prevent users from self-escalating their own role via client UPDATE
create or replace function public.prevent_role_escalation()
returns trigger
language plpgsql
security definer
as $$
begin
  if new.role is distinct from old.role and current_setting('request.jwt.claim.role', true) <> 'service_role' then
    raise exception 'Role changes require server service_role privilege';
  end if;
  new.updated_at := now();
  return new;
end;
$$;

drop trigger if exists trg_prevent_role_escalation on public.profiles;
create trigger trg_prevent_role_escalation
  before update on public.profiles
  for each row execute function public.prevent_role_escalation();

-- 2. Helper function to check trusted admin role from public.profiles
create or replace function public.is_admin()
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1
    from public.profiles
    where id = auth.uid()
      and role = 'admin'
  );
$$;

-- 3. Admin audit log table (insert ONLY via service_role; read ONLY by admin)
create table if not exists public.admin_audit_log (
  id uuid primary key default gen_random_uuid(),
  admin_id text not null,
  action text not null,
  target_id text not null,
  ip text not null,
  metadata jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now()
);

alter table public.profiles enable row level security;
alter table public.admin_audit_log enable row level security;

-- Drop ALL permissive demo policies from initial schema
drop policy if exists "Public read listings" on public.listings;
drop policy if exists "Public write listings" on public.listings;
drop policy if exists "Public update listings" on public.listings;

drop policy if exists "Public read shipments" on public.shipments;
drop policy if exists "Public write shipments" on public.shipments;
drop policy if exists "Public update shipments" on public.shipments;

drop policy if exists "Public read waypoints" on public.shipment_waypoints;
drop policy if exists "Public write waypoints" on public.shipment_waypoints;

drop policy if exists "Public read impact_ledger" on public.impact_ledger;
drop policy if exists "Public write impact_ledger" on public.impact_ledger;

drop policy if exists "Public read cooperative_pools" on public.cooperative_pools;
drop policy if exists "Public write cooperative_pools" on public.cooperative_pools;
drop policy if exists "Public update cooperative_pools" on public.cooperative_pools;

drop policy if exists "Public read circular_credits" on public.circular_credits;
drop policy if exists "Public write circular_credits" on public.circular_credits;

drop policy if exists "Public read backhaul_loads" on public.backhaul_loads;
drop policy if exists "Public update backhaul_loads" on public.backhaul_loads;

-- -----------------------------------------------------------------------------
-- Strict RLS Policies (Zero public write access!)
-- -----------------------------------------------------------------------------

-- profiles: users read/update own non-role fields; admins read all
create policy "profiles_select_self_or_admin" on public.profiles
  for select using (auth.uid() = id or public.is_admin());
create policy "profiles_update_self" on public.profiles
  for update using (auth.uid() = id) with check (auth.uid() = id);

-- admin_audit_log: ONLY admins can read; NO client inserts/updates/deletes
create policy "audit_admin_read_only" on public.admin_audit_log
  for select using (public.is_admin());

-- listings: authenticated read; farmers/traders/admins create; ONLY admins delete
create policy "listings_select_authenticated" on public.listings
  for select using (auth.role() = 'authenticated');
create policy "listings_insert_authenticated" on public.listings
  for insert with check (auth.role() = 'authenticated');
create policy "listings_update_admin_only" on public.listings
  for update using (public.is_admin()) with check (public.is_admin());
create policy "listings_delete_admin_only" on public.listings
  for delete using (public.is_admin());

-- shipments & waypoints: authenticated read; ONLY admins / service_role mutate
create policy "shipments_select_authenticated" on public.shipments
  for select using (auth.role() = 'authenticated');
create policy "shipments_write_admin_only" on public.shipments
  for all using (public.is_admin()) with check (public.is_admin());

create policy "waypoints_select_authenticated" on public.shipment_waypoints
  for select using (auth.role() = 'authenticated');
create policy "waypoints_write_admin_only" on public.shipment_waypoints
  for all using (public.is_admin()) with check (public.is_admin());

-- Ledgers (impact_ledger & circular_credits):
-- BLOCK ALL direct client-side INSERT/UPDATE/DELETE!
-- Mutations MUST go through validated Server Actions / API routes using service_role.
create policy "impact_ledger_admin_read_only" on public.impact_ledger
  for select using (public.is_admin());

create policy "circular_credits_admin_read_only" on public.circular_credits
  for select using (public.is_admin());

-- cooperative_pools & backhaul_loads: authenticated read; admin-only write
create policy "pools_select_authenticated" on public.cooperative_pools
  for select using (auth.role() = 'authenticated');
create policy "pools_write_admin_only" on public.cooperative_pools
  for all using (public.is_admin()) with check (public.is_admin());

create policy "backhaul_select_authenticated" on public.backhaul_loads
  for select using (auth.role() = 'authenticated');
create policy "backhaul_write_admin_only" on public.backhaul_loads
  for all using (public.is_admin()) with check (public.is_admin());

-- Ensure RLS is explicitly enabled across every table
alter table public.listings enable row level security;
alter table public.shipments enable row level security;
alter table public.shipment_waypoints enable row level security;
alter table public.impact_ledger enable row level security;
alter table public.cooperative_pools enable row level security;
alter table public.circular_credits enable row level security;
alter table public.backhaul_loads enable row level security;
