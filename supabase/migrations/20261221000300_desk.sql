alter table public.agencies add column desk_profile jsonb not null default '{}', add column desk_portals jsonb not null default '{}';
grant update(desk_profile,desk_portals) on public.agencies to authenticated;
alter table public.vd_offers add column category text not null default 'Altro', add column days int check(days between 1 and 365), add column highlights text;
alter table public.vd_clients add column passport_expiry date, add column segment text;
alter table public.vd_requests add column payment text check(payment in ('Da saldare','Acconto','Pagato','Rimborsato'));
create table public.vd_shares(
 agency_id uuid not null, offer_id uuid not null, trip_id uuid not null,
 primary key(agency_id,offer_id,trip_id),
 foreign key(agency_id,offer_id) references public.vd_offers(agency_id,id) on delete cascade,
 foreign key(agency_id,trip_id) references public.trips(agency_id,id) on delete cascade
);
alter table public.vd_shares enable row level security;
revoke all on public.vd_shares from public,anon,authenticated;
grant select,insert,delete on public.vd_shares to authenticated;
create policy vd_shares_staff on public.vd_shares for all to authenticated
 using (vd_private.role_for(agency_id) is not null) with check (vd_private.role_for(agency_id) is not null);
create function public.vd_travel_desk(p_token text) returns jsonb language sql stable security definer set search_path='' as $$
 select jsonb_build_object('profile',a.desk_profile,'offers',coalesce((
 select jsonb_agg(jsonb_build_object('title',o.title,'destination',o.destination,'description',o.description,
 'price',o.price,'departure',o.departure,'expires',o.expires,'days',o.days) order by o.departure)
 from public.vd_shares s join public.vd_offers o on (o.agency_id,o.id)=(s.agency_id,s.offer_id)
 where s.agency_id=t.agency_id and s.trip_id=t.id and o.status='Pubblicata' and o.seats is distinct from 0
 and o.expires>=(now() at time zone 'Europe/Rome')::date),'[]'::jsonb))
 from public.trips t join public.agencies a on a.id=t.agency_id
 where t.access_token=p_token and p_token ~ '^[0-9a-f]{32}$'
$$;
revoke all on function public.vd_travel_desk(text) from public;
grant execute on function public.vd_travel_desk(text) to anon,authenticated;
