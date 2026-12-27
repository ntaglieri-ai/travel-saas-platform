-- A quotation is a snapshot, independent of the private traveller portal.
create table public.vd_proposals (
  request_id uuid primary key references public.vd_requests(id) on delete cascade,
  agency_id uuid not null references public.agencies(id),
  token uuid not null unique default gen_random_uuid(),
  expires date not null,
  body jsonb not null
);
alter table public.vd_proposals enable row level security;
revoke all on public.vd_proposals from public, anon, authenticated;
grant select on public.vd_proposals to authenticated;
create policy proposal_staff on public.vd_proposals for select to authenticated
  using (vd_private.role_for(agency_id) is not null);

create function vd_private.invalidate_proposal() returns trigger
language plpgsql security definer set search_path='' as $$
begin
  if (new.agency_id,new.client_id,new.offer_id,new.status,new.amount,new.people,new.subject)
     is distinct from (old.agency_id,old.client_id,old.offer_id,old.status,old.amount,old.people,old.subject) then
    delete from public.vd_proposals where request_id=old.id;
  end if;
  return new;
end $$;
create trigger invalidate_proposal after update on public.vd_requests
for each row execute function vd_private.invalidate_proposal();

-- Passing null explicitly revokes the existing link. Re-publication rotates it.
create function public.vd_publish_proposal(p_agency uuid,p_request uuid,p_body jsonb)
returns uuid language plpgsql security definer set search_path='' as $$
declare
  r public.vd_requests;
  deadline date;
  result uuid;
begin
  if vd_private.role_for(p_agency) is null then raise insufficient_privilege; end if;
  select * into strict r from public.vd_requests where agency_id=p_agency and id=p_request for update;
  if p_body is null then
    delete from public.vd_proposals where request_id=r.id and agency_id=p_agency;
    return null;
  end if;
  deadline := (p_body->>'expires')::date;
  if r.status <> 'Preventivo' or r.amount is null or deadline is null
    or deadline < (now() at time zone 'Europe/Rome')::date
    or deadline > (now() at time zone 'Europe/Rome')::date + 365
    or (p_body->>'people')::int is distinct from r.people
    or (p_body->>'amount')::numeric is distinct from r.amount
    or nullif(trim(p_body->>'title'),'') is null or nullif(trim(p_body->>'program'),'') is null
    or length(p_body::text)>24000 then raise exception 'Preventivo non valido'; end if;
  insert into public.vd_proposals(request_id,agency_id,expires,body)
  values(r.id,p_agency,deadline,jsonb_build_object(
    'title',p_body->>'title','program',p_body->>'program','included',p_body->>'included',
    'excluded',p_body->>'excluded','photo',p_body->>'photo','expires',deadline,
    'amount',r.amount,'people',r.people))
  on conflict(request_id) do update set token=excluded.token,expires=excluded.expires,body=excluded.body
  returning token into result;
  return result;
end $$;

create function public.vd_read_proposal(p_token uuid) returns jsonb
language sql stable security definer set search_path='' as $$
 select p.body || jsonb_build_object('brand',jsonb_build_object('name',a.name,
   'logo',a.logo_url,'color',a.primary_color,'whatsapp',a.desk_profile->>'whatsapp',
   'email',a.desk_profile->>'email','website',a.desk_profile->>'website'))
 from public.vd_proposals p join public.agencies a on a.id=p.agency_id
 join public.vd_requests r on r.id=p.request_id and r.agency_id=p.agency_id
 where p.token=p_token and r.status='Preventivo'
 and p.expires >= (now() at time zone 'Europe/Rome')::date
$$;
revoke all on function public.vd_publish_proposal(uuid,uuid,jsonb),public.vd_read_proposal(uuid) from public,anon,authenticated;
grant execute on function public.vd_publish_proposal(uuid,uuid,jsonb) to authenticated;
grant execute on function public.vd_read_proposal(uuid) to anon,authenticated;
