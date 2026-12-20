-- Apply only after comparing the existing schema, grant inventory and RPCs.
-- Existing PIN and trip RPCs must resolve credentials against trips on each call.
create schema if not exists vd_private;
revoke all on schema vd_private from public, anon, authenticated;
grant usage on schema vd_private to authenticated;

create table vd_private.platform_admins (
  user_id uuid primary key references auth.users(id) on delete cascade
);
revoke all on vd_private.platform_admins from public, anon, authenticated;

create function vd_private.role_for(agency uuid) returns text
language sql stable security definer set search_path = '' as $$
  select case when exists (
    select 1 from vd_private.platform_admins where user_id = auth.uid()
  ) then 'platform_admin' else (
    select case when m.role::text = 'owner' then 'agency_admin'
                when m.role::text = 'editor' then 'operator' end
    from public.agency_members m where m.user_id = auth.uid() and m.agency_id = agency
  ) end
$$;
revoke all on function vd_private.role_for(uuid) from public, anon;
grant execute on function vd_private.role_for(uuid) to authenticated;

create function public.vd_my_agencies() returns table(agency_id uuid, role text, name text)
language sql stable security invoker set search_path = '' as $$
  select a.id, vd_private.role_for(a.id), a.name::text from public.agencies a
  where vd_private.role_for(a.id) is not null order by a.name, a.id
$$;
revoke all on function public.vd_my_agencies() from public, anon;
grant execute on function public.vd_my_agencies() to authenticated;

alter table public.agencies enable row level security;
alter table public.agency_members enable row level security;
alter table public.trips enable row level security;
revoke all on public.agencies, public.trips, public.agency_members from public, anon, authenticated;
alter table public.agency_members alter column role set default 'editor';
revoke all on public.trip_open_attempts from public, anon, authenticated;
grant update(client_name,destination,tagline,cover_url,data) on public.trips to authenticated;
grant select on public.agencies, public.trips, public.agency_members to authenticated;
grant update(name, logo_url, primary_color, accent_color, emergency_phone) on public.agencies to authenticated;
grant insert(agency_id, slug, pin_code, client_name, destination, tagline, cover_url), delete on public.trips to authenticated;

-- Restrictive guards also constrain legacy permissive policies.
create policy vd_staff_read on public.agency_members for select to authenticated using (user_id = auth.uid());
create policy vd_staff_guard on public.agency_members as restrictive for all
  using (user_id = auth.uid()) with check (false);
create policy vd_agency_read on public.agencies for select to authenticated using (true);
create policy vd_agency_guard on public.agencies as restrictive for all
  using (vd_private.role_for(id) is not null) with check (vd_private.role_for(id) in ('agency_admin','platform_admin'));
create policy vd_brand_update on public.agencies for update to authenticated using (true);
create policy vd_brand_guard on public.agencies as restrictive for update
  using (vd_private.role_for(id) in ('agency_admin','platform_admin'));
create policy vd_trip_access on public.trips for all to authenticated
  using (vd_private.role_for(agency_id) is not null);
create policy vd_trip_guard on public.trips as restrictive for all
  using (vd_private.role_for(agency_id) is not null) with check (vd_private.role_for(agency_id) is not null);
create policy vd_delete_guard on public.trips as restrictive for delete
  using (vd_private.role_for(agency_id) in ('agency_admin','platform_admin'));

-- Existing constraints already enforce unique access_token and slug.
create unique index vd_unique_slug on public.trips(lower(slug));
create unique index vd_trip_agency on public.trips(agency_id,id);
create table public.vd_documents (
  id uuid primary key default gen_random_uuid(),
  agency_id uuid not null,
  trip_id uuid not null,
  filename text not null,
  content bytea not null check (octet_length(content) <= 5242880),
  foreign key (agency_id,trip_id) references public.trips(agency_id,id) on delete cascade
);
alter table public.vd_documents enable row level security;
revoke all on public.vd_documents from public, anon, authenticated;
grant select,insert,delete on public.vd_documents to authenticated;
create policy vd_docs on public.vd_documents for all to authenticated
  using (vd_private.role_for(agency_id) is not null) with check (vd_private.role_for(agency_id) is not null);

-- Anonymous visitors see a brand only for their token or on a single-agency installation.
create function public.vd_brand(p_token text) returns jsonb
language sql stable security definer set search_path = '' as $$
  select jsonb_build_object('id',a.id,'name',a.name,'logo_url',a.logo_url,
    'primary_color',a.primary_color,'accent_color',a.accent_color,'emergency_phone',a.emergency_phone)
  from public.agencies a
  where (p_token is null and (select count(*) from public.agencies) = 1)
    or (p_token ~ '^[0-9a-f]{32}$' and exists (
      select 1 from public.trips t where t.agency_id = a.id and t.access_token = p_token))
$$;
revoke all on function public.vd_brand(text) from public;
grant execute on function public.vd_brand(text) to anon, authenticated;

-- Rotate all three credentials together. Old PIN + slug cannot recover a new link.
create function public.vd_rotate(p_agency uuid, p_trip uuid) returns boolean
language plpgsql security definer set search_path = '' as $$
begin
  if coalesce(vd_private.role_for(p_agency),'') not in ('agency_admin','platform_admin') then return false; end if;
  update public.trips set access_token = replace(gen_random_uuid()::text,'-',''),
    slug = 'v-' || left(gen_random_uuid()::text,8),
    pin_code = lpad(((('x'||left(gen_random_uuid()::text,6))::bit(24)::integer) % 10000)::text,4,'0')
  where agency_id = p_agency and id = p_trip;
  return found;
end
$$;
revoke all on function public.vd_rotate(uuid,uuid) from public, anon;
grant execute on function public.vd_rotate(uuid,uuid) to authenticated;
