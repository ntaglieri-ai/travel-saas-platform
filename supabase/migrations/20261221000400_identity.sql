create function public.vd_identity(p_id uuid) returns jsonb
language sql stable security definer set search_path='' as $$
 select jsonb_build_object('name',name,'logo_url',logo_url,'primary_color',primary_color,'accent_color',accent_color)
 from public.agencies where id=p_id
$$;
revoke all on function public.vd_identity(uuid) from public;
grant execute on function public.vd_identity(uuid) to anon,authenticated;
