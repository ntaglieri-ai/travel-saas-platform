create function public.vd_is_platform_admin() returns boolean
language sql stable security definer set search_path='' as $$
 select exists(select 1 from vd_private.platform_admins where user_id=auth.uid())
$$;
create function public.vd_new_agency(p_name text) returns uuid
language plpgsql security definer set search_path='' as $$
declare new_id uuid;
begin
 if not public.vd_is_platform_admin() then raise insufficient_privilege; end if;
 if p_name is null or length(trim(p_name)) not between 2 and 80 then raise invalid_parameter_value; end if;
 insert into public.agencies(name,slug,primary_color,accent_color)
 values(trim(p_name),'vd-'||replace(gen_random_uuid()::text,'-',''),'#0F172A','#D97706') returning id into new_id;
 return new_id;
end $$;
revoke all on function public.vd_is_platform_admin(),public.vd_new_agency(text) from public,anon;
grant execute on function public.vd_is_platform_admin(),public.vd_new_agency(text) to authenticated;
