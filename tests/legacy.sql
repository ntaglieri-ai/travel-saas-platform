-- Isolated test fixture only. Models the contracts observed on travel-saas-db.
create table public.agencies (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  slug text not null unique,
  logo_url text,
  primary_color text,
  accent_color text,
  emergency_phone text
);
create table public.agency_members (
  agency_id uuid not null references public.agencies,
  user_id uuid not null references auth.users on delete cascade,
  role text not null default 'owner' check (role in ('owner','editor')),
  primary key (agency_id,user_id)
);
create index vd_user_memberships on public.agency_members(user_id);
create table public.trips (
  id uuid primary key default gen_random_uuid(),
  agency_id uuid not null references public.agencies,
  created_at timestamptz not null default now(),
  slug text not null unique check(length(slug) between 1 and 60),
  pin_code text not null check(pin_code ~ '^[0-9]{4}$'),
  access_token text not null unique default replace(gen_random_uuid()::text,'-',''),
  client_name text not null,
  destination text not null,
  tagline text,
  cover_url text,
  data jsonb not null default '{}'
);
create table public.trip_open_attempts (
  slug text primary key,
  failed_count integer not null default 0,
  updated_at timestamptz default now(),
  locked_until timestamptz
);
alter table public.trip_open_attempts enable row level security;
alter table public.agencies enable row level security;
alter table public.agency_members enable row level security;
alter table public.trips enable row level security;
revoke all on public.agencies,public.agency_members,public.trips from public,anon,authenticated;

create function public.get_trip_bundle_by_token(p_token text) returns jsonb
language sql stable security definer set search_path = '' as $$
  select jsonb_build_object('clientName',client_name,'destination',destination,
    'tagline',tagline,'coverUrl',cover_url,'data',data)
  from public.trips where access_token = p_token and p_token ~ '^[a-f0-9]{32}$'
$$;

create function public.save_trip_by_token(p_token text,p_data jsonb) returns boolean
language plpgsql security definer set search_path = '' as $$
begin
  if jsonb_typeof(p_data) <> 'object' or octet_length(p_data::text) > 1000000 then raise exception 'invalid data'; end if;
  update public.trips set data = p_data where access_token = p_token and p_token ~ '^[a-f0-9]{32}$';
  return found;
end $$;

create function public.open_trip_by_code(p_slug text,p_pin text) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare
  code text := lower(trim(coalesce(p_slug,'')));
  previous public.trip_open_attempts;
  token text;
begin
  if code='' or length(code)>80 then return jsonb_build_object('status','invalid'); end if;
  select * into previous from public.trip_open_attempts where slug=code for update;
  if previous.locked_until>now() then return jsonb_build_object('status','locked','retryAfter',900); end if;
  select access_token into token from public.trips where slug=code and pin_code=trim(p_pin);
  if token is not null then
    delete from public.trip_open_attempts where slug=code;
    return jsonb_build_object('status','ok','token',token);
  end if;
  insert into public.trip_open_attempts as a (slug,failed_count) values(code,1)
  on conflict (slug) do update set failed_count=case when a.locked_until<=now() then 1 else a.failed_count+1 end,
  locked_until=case when a.locked_until is null and a.failed_count>=4 then now()+interval '15 minutes' end
  returning * into previous;
  if previous.locked_until>now() then return jsonb_build_object('status','locked','retryAfter',900); end if;
  return jsonb_build_object('status','invalid','attemptsLeft',5-previous.failed_count);
end $$;

revoke all on function public.get_trip_bundle_by_token(text),public.save_trip_by_token(text,jsonb),
  public.open_trip_by_code(text,text) from public;
grant execute on function public.get_trip_bundle_by_token(text),public.save_trip_by_token(text,jsonb),
  public.open_trip_by_code(text,text) to anon,authenticated;
