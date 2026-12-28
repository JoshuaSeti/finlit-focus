alter table public.twin_signouts add column if not exists on_wall boolean not null default false;

-- Anyone can read the wall. Town, signature and requests are only for people recorded as 18 or over.
create or replace function public.signout_wall()
returns table (name text, word text, town text, signature text, name_color text, link_id uuid, mine boolean)
language sql stable security definer set search_path = public as $$
  select split_part(trim(s.name), ' ', 1), s.word,
    case when p.age >= 18 then t.town end,
    s.signature,
    s.name_color,
    case when p.age >= 18 and s.user_id <> auth.uid()
      and exists (select 1 from profiles v join twin_profiles vt on vt.user_id = v.user_id where v.user_id = auth.uid() and v.age >= 18)
      then t.link_id end,
    coalesce(s.user_id = auth.uid(), false)
  from twin_signouts s
  join twin_profiles t on t.user_id = s.user_id
  left join profiles p on p.user_id = s.user_id
  where s.on_wall and s.year = 2026
    and (select count(*) from twin_reports r where r.reported = s.user_id) < 3
    and not exists (select 1 from twin_blocks b where (b.blocker = auth.uid() and b.blocked = s.user_id) or (b.blocker = s.user_id and b.blocked = auth.uid()))
  order by coalesce(s.user_id = auth.uid(), false) desc, random()
  limit 60
$$;

create or replace function public.wall_card(p_link uuid)
returns table (name text, word text, signature text, name_color text)
language sql stable security definer set search_path = public as $$
  select split_part(trim(s.name), ' ', 1), s.word, s.signature, s.name_color
  from twin_profiles t join twin_signouts s on s.user_id = t.user_id and s.year = 2026 and s.on_wall
  where t.link_id = p_link and (select count(*) from twin_reports r where r.reported = s.user_id) < 3
$$;
grant execute on function public.wall_card(uuid) to anon, authenticated;

create or replace function public.wall_join(p_on boolean) returns boolean
language plpgsql security definer set search_path = public as $$
begin
  update twin_signouts set on_wall = p_on where user_id = auth.uid() and year = 2026;
  return found;
end $$;

create or replace function public.wall_request(p_link uuid) returns text
language plpgsql security definer set search_path = public as $$
declare me uuid := auth.uid(); them uuid;
begin
  select t.user_id into them from twin_profiles t
    join twin_signouts s on s.user_id = t.user_id and s.on_wall and s.year = 2026
    join profiles p on p.user_id = t.user_id and p.age >= 18
    where t.link_id = p_link and t.user_id <> me;
  if them is null or not exists (select 1 from twin_profiles t join profiles p on p.user_id = t.user_id and p.age >= 18 where t.user_id = me)
    or exists (select 1 from twin_blocks where (blocker = me and blocked = them) or (blocker = them and blocked = me))
    then return 'unavailable'; end if;
  if (select count(*) from twin_request_log where user_id = me and created_at > now() - interval '1 day') >= 20 then return 'limit'; end if;
  insert into twin_connects (from_user, to_link) values (me, p_link) on conflict do nothing;
  if found then insert into twin_request_log (user_id) values (me); end if;
  return 'ok';
end $$;

revoke execute on function public.wall_join(boolean), public.wall_request(uuid) from public, anon;
grant execute on function public.wall_join(boolean), public.wall_request(uuid) to authenticated;
grant execute on function public.signout_wall() to anon, authenticated;
