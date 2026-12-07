-- Radar & Jebakan Perangkat — consent-based device tracking schema
-- Run in the Supabase SQL Editor after creating the project.

create extension if not exists pgcrypto;

create table if not exists public.admins (
  user_id uuid primary key references auth.users(id) on delete cascade,
  created_at timestamptz not null default now()
);

create or replace function public.is_device_admin()
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1 from public.admins where user_id = (select auth.uid())
  );
$$;

create table if not exists public.devices (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  name text not null check (length(name) between 1 and 80),
  platform text not null default 'android',
  last_lat double precision,
  last_lng double precision,
  battery_level smallint check (battery_level between 0 and 100),
  battery_critical boolean not null default false,
  last_seen timestamptz,
  lost_mode boolean not null default false,
  created_at timestamptz not null default now(),
  constraint devices_coordinate_range check (
    (last_lat is null and last_lng is null)
    or (last_lat between -90 and 90 and last_lng between -180 and 180)
  )
);

create index if not exists devices_user_id_idx on public.devices(user_id);
create index if not exists devices_last_seen_idx on public.devices(last_seen desc);

create table if not exists public.location_history (
  id bigint generated always as identity primary key,
  device_id uuid not null references public.devices(id) on delete cascade,
  user_id uuid not null references auth.users(id) on delete cascade,
  latitude double precision not null check (latitude between -90 and 90),
  longitude double precision not null check (longitude between -180 and 180),
  accuracy double precision,
  recorded_at timestamptz not null default now()
);

create index if not exists location_history_device_time_idx
  on public.location_history(device_id, recorded_at desc);
create index if not exists location_history_user_time_idx
  on public.location_history(user_id, recorded_at desc);

create table if not exists public.geofences (
  id uuid primary key default gen_random_uuid(),
  admin_id uuid not null references auth.users(id) on delete cascade,
  name text not null default 'Zona aman' check (length(name) between 1 and 80),
  latitude double precision not null check (latitude between -90 and 90),
  longitude double precision not null check (longitude between -180 and 180),
  radius_m integer not null default 250 check (radius_m between 25 and 100000),
  created_at timestamptz not null default now()
);

create table if not exists public.intruder_logs (
  id uuid primary key default gen_random_uuid(),
  device_id uuid not null references public.devices(id) on delete cascade,
  user_id uuid not null references auth.users(id) on delete cascade,
  event_type text not null default 'user_report'
    check (event_type in ('user_report', 'sos', 'lost_mode_acknowledged')),
  message text check (message is null or length(message) <= 500),
  attachment_path text,
  created_at timestamptz not null default now()
);

create index if not exists intruder_logs_device_time_idx
  on public.intruder_logs(device_id, created_at desc);

alter table public.admins enable row level security;
alter table public.devices enable row level security;
alter table public.location_history enable row level security;
alter table public.geofences enable row level security;
alter table public.intruder_logs enable row level security;

create policy "Admins can read their own role"
  on public.admins for select to authenticated
  using (user_id = (select auth.uid()));

create policy "Device owners and admins can read devices"
  on public.devices for select to authenticated
  using (user_id = (select auth.uid()) or (select public.is_device_admin()));
create policy "Users can register their own devices"
  on public.devices for insert to authenticated
  with check (user_id = (select auth.uid()));
create policy "Device owners and admins can update devices"
  on public.devices for update to authenticated
  using (user_id = (select auth.uid()) or (select public.is_device_admin()))
  with check (user_id = (select auth.uid()) or (select public.is_device_admin()));
create policy "Admins can delete devices"
  on public.devices for delete to authenticated
  using ((select public.is_device_admin()));

create policy "Owners and admins can read location history"
  on public.location_history for select to authenticated
  using (user_id = (select auth.uid()) or (select public.is_device_admin()));
create policy "A device user can add its own location"
  on public.location_history for insert to authenticated
  with check (
    user_id = (select auth.uid())
    and exists (
      select 1 from public.devices d
      where d.id = device_id and d.user_id = (select auth.uid())
    )
  );

create policy "Admins can manage geofences"
  on public.geofences for all to authenticated
  using ((select public.is_device_admin()))
  with check ((select public.is_device_admin()) and admin_id = (select auth.uid()));

create policy "Owners and admins can read reports"
  on public.intruder_logs for select to authenticated
  using (user_id = (select auth.uid()) or (select public.is_device_admin()));
create policy "Device users can submit voluntary reports"
  on public.intruder_logs for insert to authenticated
  with check (
    user_id = (select auth.uid())
    and exists (
      select 1 from public.devices d
      where d.id = device_id and d.user_id = (select auth.uid())
    )
  );

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('sos-attachments', 'sos-attachments', false, 5242880, array['image/jpeg', 'image/png', 'image/webp'])
on conflict (id) do nothing;

create policy "Users can upload their own selected report images"
  on storage.objects for insert to authenticated
  with check (
    bucket_id = 'sos-attachments'
    and (storage.foldername(name))[1] = (select auth.uid())::text
  );
create policy "Users and admins can read report images"
  on storage.objects for select to authenticated
  using (
    bucket_id = 'sos-attachments'
    and (
      (storage.foldername(name))[1] = (select auth.uid())::text
      or (select public.is_device_admin())
    )
  );

-- Enable Realtime for tables used by the dashboard and foreground device app.
do $$
begin
  alter publication supabase_realtime add table public.devices;
exception when duplicate_object then null;
end $$;

do $$
begin
  alter publication supabase_realtime add table public.location_history;
exception when duplicate_object then null;
end $$;

do $$
begin
  alter publication supabase_realtime add table public.geofences;
exception when duplicate_object then null;
end $$;

do $$
begin
  alter publication supabase_realtime add table public.intruder_logs;
exception when duplicate_object then null;
end $$;

-- After creating your admin account in Supabase Auth, run:
-- insert into public.admins (user_id) values ('YOUR-AUTH-USER-UUID');
