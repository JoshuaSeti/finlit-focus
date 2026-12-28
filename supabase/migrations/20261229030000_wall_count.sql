create or replace function public.wall_count() returns int
language sql stable security definer set search_path = public as $$
  select count(*)::int from twin_signouts s where s.on_wall and s.year = 2026
    and (select count(*) from twin_reports r where r.reported = s.user_id) < 3
$$;
grant execute on function public.wall_count() to anon, authenticated;
