-- Keep earlier replies for staff even after the public link is replaced.
create table public.vd_proposal_replies (
  token uuid primary key,
  agency_id uuid not null references public.agencies(id),
  request_id uuid not null references public.vd_requests(id) on delete cascade,
  decision text not null check (decision in ('accepted','changes')),
  message text not null check (length(message) <= 1200),
  replied_at timestamptz not null default now()
);
create index vd_reply_request on public.vd_proposal_replies(agency_id,request_id,replied_at desc);
alter table public.vd_proposal_replies enable row level security;
revoke all on public.vd_proposal_replies from public,anon,authenticated;
grant select on public.vd_proposal_replies to authenticated;
create policy reply_staff on public.vd_proposal_replies for select to authenticated
  using (vd_private.role_for(agency_id) is not null);

create function public.vd_reply_proposal(p_token uuid,p_decision text,p_message text)
returns boolean language plpgsql security definer set search_path='' as $$
declare p public.vd_proposals;
begin
  if p_decision is null or p_decision not in ('accepted','changes')
    or p_message is null or length(p_message)>1200
    or (p_decision='changes' and p_message !~ '[^[:space:]]') then return false; end if;
  select * into p from public.vd_proposals where token=p_token
    and body->'confirmation' = 'true'::jsonb
    and expires >= (now() at time zone 'Europe/Rome')::date for update;
  if not found or not exists (select from public.vd_requests where id=p.request_id
    and agency_id=p.agency_id and status='Preventivo') then return false; end if;
  insert into public.vd_proposal_replies(token,agency_id,request_id,decision,message)
    values(p.token,p.agency_id,p.request_id,p_decision,case when p_decision='changes' then trim(p_message) else '' end)
    on conflict do nothing;
  return found;
end $$;
revoke all on function public.vd_reply_proposal(uuid,text,text) from public;
grant execute on function public.vd_reply_proposal(uuid,text,text) to anon,authenticated;

-- Lock in the same order as publication. Never accept a stale version.
create function public.vd_confirm_proposal(p_agency uuid,p_request uuid,p_token uuid,p_destination text,p_pin text)
returns uuid language plpgsql security invoker set search_path='' as $$
begin
  perform 1 from public.vd_requests where id=p_request and agency_id=p_agency
    and status='Preventivo' and trip_id is null for update;
  if not found or nullif(trim(p_destination),'') is null or p_pin is null or p_pin !~ '^[0-9]{4}$'
    or not exists (select from public.vd_proposals p join public.vd_proposal_replies d using(token,agency_id,request_id)
      where p.agency_id=p_agency and p.request_id=p_request and p.token=p_token
      and d.decision='accepted' and p.expires >= (now() at time zone 'Europe/Rome')::date)
    then raise exception 'Proposta non confermabile'; end if;
  update public.vd_requests set status='Confermata' where id=p_request and agency_id=p_agency;
  return public.vd_create_portal(p_agency,p_request,p_destination,p_pin);
end $$;
revoke all on function public.vd_confirm_proposal(uuid,uuid,uuid,text,text) from public,anon;
grant execute on function public.vd_confirm_proposal(uuid,uuid,uuid,text,text) to authenticated;
create or replace function public.vd_read_proposal(p_token uuid) returns jsonb
language sql stable security definer set search_path='' as $$
 select p.body || jsonb_build_object('reply',(select decision from public.vd_proposal_replies where token=p.token)) || jsonb_build_object('brand',jsonb_build_object('name',a.name,
   'logo',a.logo_url,'color',a.primary_color,'whatsapp',a.desk_profile->>'whatsapp',
   'email',a.desk_profile->>'email','website',a.desk_profile->>'website'))
 from public.vd_proposals p join public.agencies a on a.id=p.agency_id
 join public.vd_requests r on r.id=p.request_id and r.agency_id=p.agency_id
 where p.token=p_token and r.status='Preventivo'
 and p.expires >= (now() at time zone 'Europe/Rome')::date
$$;

create view public.vd_pending_replies with (security_invoker=true) as
 select d.* from public.vd_proposal_replies d
 join public.vd_proposals p using(token,agency_id,request_id);
revoke all on public.vd_pending_replies from public,anon;
grant select on public.vd_pending_replies to authenticated;

-- Only an explicit operator choice enables replies. Existing links remain read-only.
create or replace function public.vd_publish_proposal(p_agency uuid,p_request uuid,p_body jsonb)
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
    'confirmation',coalesce(p_body->'confirmation' = 'true'::jsonb,false),
    'title',p_body->>'title','program',p_body->>'program','included',p_body->>'included',
    'excluded',p_body->>'excluded','photo',p_body->>'photo','expires',deadline,
    'amount',r.amount,'people',r.people))
  on conflict(request_id) do update set token=excluded.token,expires=excluded.expires,body=excluded.body
  returning token into result;
  return result;
end $$;
