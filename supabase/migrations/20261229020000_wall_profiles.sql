alter table public.twin_signouts add column if not exists wall_id uuid not null default gen_random_uuid();

drop function if exists public.signout_wall();
create function public.signout_wall()
returns table (name text, word text, town text, signature text, name_color text, wall_id uuid, mine boolean)
language sql stable security definer set search_path = public as $$
  select split_part(trim(s.name), ' ', 1), s.word, case when p.age >= 18 then t.town end,
    s.signature, s.name_color, s.wall_id, coalesce(s.user_id = auth.uid(), false)
  from twin_signouts s
  join twin_profiles t on t.user_id = s.user_id
  left join profiles p on p.user_id = s.user_id
  where s.on_wall and s.year = 2026
    and (select count(*) from twin_reports r where r.reported = s.user_id) < 3
    and not exists (select 1 from twin_blocks b where (b.blocker = auth.uid() and b.blocked = s.user_id) or (b.blocker = s.user_id and b.blocked = auth.uid()))
  order by coalesce(s.user_id = auth.uid(), false) desc, random()
  limit 60
$$;

create or replace function public.signout_wall_row(p_wall uuid)
returns table (user_id uuid, name text, word text, town text, signature text, name_color text, mine boolean)
language sql stable security definer set search_path = public as $$
  select s.user_id, split_part(trim(s.name), ' ', 1), s.word, case when p.age >= 18 then t.town end,
    s.signature, s.name_color, coalesce(s.user_id = auth.uid(), false)
  from twin_signouts s
  join twin_profiles t on t.user_id = s.user_id
  left join profiles p on p.user_id = s.user_id
  where s.wall_id = p_wall and s.on_wall and s.year = 2026
    and (select count(*) from twin_reports r where r.reported = s.user_id) < 3
    and not exists (select 1 from twin_blocks b where (b.blocker = auth.uid() and b.blocked = s.user_id) or (b.blocker = s.user_id and b.blocked = auth.uid()))
$$;
revoke execute on function public.signout_wall_row(uuid) from public, anon, authenticated;

create or replace function public.wall_profile(p_wall uuid)
returns table (name text, word text, town text, signature text, name_color text, code text, link_id uuid, mine boolean)
language sql stable security definer set search_path = public as $$
  select w.name, w.word, w.town, w.signature, w.name_color, t.code,
    case when p.age >= 18 and not w.mine
      and exists (select 1 from profiles v join twin_profiles vt on vt.user_id = v.user_id where v.user_id = auth.uid() and v.age >= 18)
      then t.link_id end,
    w.mine
  from signout_wall_row(p_wall) w
  join twin_profiles t on t.user_id = w.user_id
  left join profiles p on p.user_id = w.user_id
$$;
grant execute on function public.signout_wall(), public.wall_profile(uuid) to anon, authenticated;
