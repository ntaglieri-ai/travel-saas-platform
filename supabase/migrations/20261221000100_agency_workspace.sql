-- Requires 20261220000100. The agency programme is independent of the traveller's editable data.
create table public.vd_offers (
 id uuid primary key default gen_random_uuid(), agency_id uuid not null references public.agencies,
 title text not null check(length(trim(title)) between 1 and 120),
 destination text not null, description text not null, photo text,
 price numeric(10,2) not null check(price>=0), seats integer check(seats>=0),
 departure date not null, expires date not null check(expires<=departure),
 status text not null check(status in ('Bozza','Pubblicata','Archiviata')),
 unique(agency_id,id)
);
create table public.vd_clients (
 id uuid primary key default gen_random_uuid(), agency_id uuid not null references public.agencies,
 name text not null check(length(trim(name)) between 1 and 80),email text,phone text,notes text,
 check(coalesce(nullif(trim(email),''),nullif(trim(phone),'')) is not null),
 unique(agency_id,id)
);
create table public.vd_requests (
 id uuid primary key default gen_random_uuid(), agency_id uuid not null,
 client_id uuid not null,offer_id uuid,trip_id uuid,subject text not null,people int not null check(people>0),
 amount numeric(10,2) check(amount>=0), notes text,created_at timestamptz not null default now(),
 status text not null check(status in ('Richiesta','Preventivo','Confermata','Persa')),
 foreign key(agency_id,client_id) references public.vd_clients(agency_id,id),
 foreign key(agency_id,offer_id) references public.vd_offers(agency_id,id),
 foreign key(agency_id,trip_id) references public.trips(agency_id,id) on delete set null (trip_id),
 unique(agency_id,trip_id)
);
create table public.vd_stops (
 id uuid primary key default gen_random_uuid(),agency_id uuid not null,trip_id uuid not null,
 day date not null,at_time time not null,kind text not null,title text not null,details text,
 foreign key(agency_id,trip_id) references public.trips(agency_id,id) on delete cascade
);
create index vd_stop_order on public.vd_stops(agency_id,trip_id,day,at_time);
create index vd_request_client on public.vd_requests(agency_id,client_id);
create index vd_document_trip on public.vd_documents(agency_id,trip_id);
do $$
declare rel text;
begin
 foreach rel in array array['vd_offers','vd_clients','vd_requests','vd_stops'] loop
  execute format('alter table public.%I enable row level security',rel);
  execute format('revoke all on public.%I from public,anon,authenticated',rel);
  execute format('grant select,insert,update on public.%I to authenticated',rel);
  execute format('create policy staff on public.%I for all to authenticated using (vd_private.role_for(agency_id) is not null) with check (vd_private.role_for(agency_id) is not null)',rel);
 end loop;
end $$;
grant delete on public.vd_stops to authenticated;

-- Only the programme and document labels can be cached in the traveller app.
create function public.vd_program(p_token text) returns jsonb
language sql stable security definer set search_path='' as $$
 select jsonb_build_object(
 'stops', coalesce((select jsonb_agg(jsonb_build_object('day',s.day,'time',left(s.at_time::text,5),
 'kind',s.kind,'title',s.title,'details',s.details) order by s.day,s.at_time,s.id)
 from public.vd_stops s where (s.agency_id,s.trip_id)=(t.agency_id,t.id)),'[]'),
 'documents',coalesce((select jsonb_agg(jsonb_build_object('id',d.id,'filename',d.filename) order by d.filename,d.id)
 from public.vd_documents d where (d.agency_id,d.trip_id)=(t.agency_id,t.id)),'[]'))
 from public.trips t where t.access_token=p_token and p_token ~ '^[0-9a-f]{32}$'
$$;
create function public.vd_pdf(p_token text,p_id uuid) returns text
language sql stable security definer set search_path='' as $$
 select encode(d.content,'base64') from public.trips t join public.vd_documents d
 on (d.agency_id,d.trip_id)=(t.agency_id,t.id)
 where t.access_token=p_token and p_token ~ '^[0-9a-f]{32}$' and d.id=p_id
$$;
revoke all on function public.vd_program(text),public.vd_pdf(text,uuid) from public;
grant execute on function public.vd_program(text),public.vd_pdf(text,uuid) to anon,authenticated;

-- Lock the request so a repeated click returns the existing portal.
create function public.vd_create_portal(p_agency uuid,p_request uuid,p_destination text,p_pin text)
returns uuid language plpgsql security invoker set search_path='' as $$
declare req public.vd_requests; created uuid;
begin
 select * into strict req from public.vd_requests
 where agency_id=p_agency and id=p_request and status='Confermata' for update;
 if req.trip_id is not null then return req.trip_id; end if;
 if length(trim(p_destination)) not between 1 and 60 then raise exception 'Destinazione non valida'; end if;
 insert into public.trips(agency_id,client_name,destination,slug,pin_code)
 select p_agency,c.name,trim(p_destination),'v-'||left(gen_random_uuid()::text,8),p_pin
 from public.vd_clients c where c.agency_id=p_agency and c.id=req.client_id returning id into strict created;
 update public.vd_requests set trip_id=created where agency_id=p_agency and id=p_request;
 return created;
end $$;
revoke all on function public.vd_create_portal(uuid,uuid,text,text) from public,anon;
grant execute on function public.vd_create_portal(uuid,uuid,text,text) to authenticated;
