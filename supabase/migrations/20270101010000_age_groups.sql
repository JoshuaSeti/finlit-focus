-- Under-18s and adults cannot find or reach each other. Unknown age connects with nobody.
create or replace function private.same_age_group(a uuid, b uuid) returns boolean
language sql stable security definer set search_path = public as $$
  select coalesce((select (x.age < 18) = (y.age < 18) from profiles x, profiles y where x.user_id = a and y.user_id = b), false)
$$;

-- A saved age can only be corrected by an admin, so nobody can switch groups.
create or replace function public.lock_age() returns trigger language plpgsql security definer set search_path = public as $$
begin
  if old.age is not null and auth.uid() = old.user_id and not private.is_admin(auth.uid()) then new.age := old.age; end if;
  return new;
end $$;
drop trigger if exists lock_age on public.profiles;
create trigger lock_age before update of age on public.profiles for each row execute function public.lock_age();

-- Safety net for every route that creates a link.
create or replace function public.age_group_guard() returns trigger language plpgsql security definer set search_path = public as $$
declare a uuid; b uuid;
begin
  if tg_table_name = 'twin_connects' then
    a := new.from_user; select user_id into b from twin_profiles where link_id = new.to_link;
  else a := new.user_id; b := new.friend_id; end if;
  if not private.same_age_group(a, b) then return null; end if;
  return new;
end $$;
drop trigger if exists age_guard on public.twin_connects;
create trigger age_guard before insert on public.twin_connects for each row execute function public.age_group_guard();
drop trigger if exists age_guard on public.learner_friends;
create trigger age_guard before insert on public.learner_friends for each row execute function public.age_group_guard();

create or replace function public.wall_request(p_link uuid) returns text
language plpgsql security definer set search_path = public as $$
declare me uuid := auth.uid(); them uuid;
begin
  select t.user_id into them from twin_profiles t
    join twin_signouts s on s.user_id = t.user_id and s.on_wall and s.year = 2026
    join profiles p on p.user_id = t.user_id and private.same_age_group(me, t.user_id)
    where t.link_id = p_link and t.user_id <> me;
  if them is null
    or exists (select 1 from twin_blocks where (blocker = me and blocked = them) or (blocker = them and blocked = me))
    then return 'unavailable'; end if;
  if (select count(*) from twin_request_log where user_id = me and created_at > now() - interval '1 day') >= 20 then return 'limit'; end if;
  insert into twin_connects (from_user, to_link) values (me, p_link) on conflict do nothing;
  if found then insert into twin_request_log (user_id) values (me); end if;
  return 'ok';
end $$;

create or replace function public.wall_profile(p_wall uuid)
returns table (name text, word text, town text, signature text, name_color text, code text, link_id uuid, mine boolean)
language sql stable security definer set search_path = public as $$
  select w.name, w.word, w.town, w.signature, w.name_color, t.code,
    case when not w.mine and private.same_age_group(auth.uid(), w.user_id) then t.link_id end,
    w.mine
  from signout_wall_row(p_wall) w
  join twin_profiles t on t.user_id = w.user_id
  left join profiles p on p.user_id = w.user_id
$$;

create or replace function public.twin_find_matches() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  if not new.visible or new.code is null then return null; end if;
  with best as (
    select t.user_id as other, round(
        70 * (1 - (abs(t.save_pct - new.save_pct) + abs(t.risk_pct - new.risk_pct) + abs(t.share_pct - new.share_pct)) / 300.0)
      + 10 * ((substr(t.code,1,1) = substr(new.code,1,1))::int + (substr(t.code,2,1) = substr(new.code,2,1))::int
            + (substr(t.code,5,1) = substr(new.code,5,1))::int))::int as score
    from twin_profiles t left join profiles p on p.user_id = t.user_id
    where t.user_id <> new.user_id and t.visible and t.code is not null and private.same_age_group(new.user_id, t.user_id)
      and not exists (select 1 from twin_blocks b where (b.blocker = new.user_id and b.blocked = t.user_id)
                                                     or (b.blocker = t.user_id and b.blocked = new.user_id))
    order by score desc, random() limit 5)
  insert into twin_matches (user_id, other_id, score)
  select new.user_id, other, score from best where score >= 75
  union all select other, new.user_id, score from best where score >= 75
  on conflict (user_id, other_id) do update set score = excluded.score;
  return null;
end $$;

create or replace function public.circle_people()
returns table (link_id uuid, name text, town text, word text, shared text[])
language sql stable security definer set search_path = public as $$
  select t.link_id, t.name, case when p.age >= 18 then t.town end, t.word,
    array(select unnest(i.picks) intersect select unnest(mi.picks))
  from twin_profiles me
  join profiles mp on mp.user_id = me.user_id
  join twin_interests mi on mi.user_id = me.user_id
  join twin_profiles t on t.user_id <> me.user_id and t.visible
  join profiles p on p.user_id = t.user_id and private.same_age_group(me.user_id, t.user_id)
  join twin_interests i on i.user_id = t.user_id and i.picks && mi.picks
  where me.user_id = auth.uid() and me.visible
    and not exists (select 1 from twin_blocks b where (b.blocker = me.user_id and b.blocked = t.user_id) or (b.blocker = t.user_id and b.blocked = me.user_id))
    and not exists (select 1 from twin_connects c where (c.from_user = me.user_id and c.to_link = t.link_id) or (c.from_user = t.user_id and c.to_link = me.link_id))
  order by cardinality(array(select unnest(i.picks) intersect select unnest(mi.picks))) desc, random()
  limit 10
$$;

create or replace function public.people_list()
returns table (id uuid, name text, town text, bio text, status text)
language sql stable security definer set search_path = public as $$
  select p.id, left(coalesce(nullif(trim(p.display_name), ''), split_part(p.full_name, ' ', 1), 'Member'), 40), case when p.age >= 18 then left(p.town, 40) end, left(p.bio, 140),
    case when a.user_id is not null and b.user_id is not null then 'friends' when a.user_id is not null then 'sent'
         when b.user_id is not null then 'incoming' else 'new' end
  from profiles p
  left join learner_friends a on a.user_id = auth.uid() and a.friend_id = p.user_id
  left join learner_friends b on b.user_id = p.user_id and b.friend_id = auth.uid()
  where auth.uid() is not null and p.user_id <> auth.uid() and private.same_age_group(auth.uid(), p.user_id) and (p.show_publicly or b.user_id is not null)
    and not exists (select 1 from user_roles r where r.user_id = p.user_id)
    and not exists (select 1 from twin_blocks k where (k.blocker = auth.uid() and k.blocked = p.user_id) or (k.blocker = p.user_id and k.blocked = auth.uid()))
  order by (b.user_id is not null and a.user_id is null) desc, p.updated_at desc limit 200
$$;

create or replace function public.twin_people()
returns table (link_id uuid, name text, town text, word text, status text, contact text, profile_id uuid, invite boolean, score int)
language sql stable security definer set search_path = public as $$
  with me as (select * from twin_profiles where user_id = auth.uid()),
  x as (
    select t.*, m.score, me.visible me_visible,
      exists (select 1 from twin_connects c where c.from_user = me.user_id and c.to_link = t.link_id) sent,
      exists (select 1 from twin_connects c where c.from_user = t.user_id and c.to_link = me.link_id) got,
      coalesce(t.link_id = me.invited_by or t.invited_by = me.link_id, false) invite
    from me join twin_profiles t on t.user_id <> me.user_id
    left join twin_matches m on m.user_id = me.user_id and m.other_id = t.user_id
    where private.same_age_group(me.user_id, t.user_id) and not exists (select 1 from twin_blocks b
      where (b.blocker = me.user_id and b.blocked = t.user_id) or (b.blocker = t.user_id and b.blocked = me.user_id)))
  select x.link_id, x.name, case when p.age >= 18 then x.town end, x.word,
    case when sent and got then 'friends' when got then 'incoming' when sent then 'sent' else 'new' end,
    case when sent and got and x.share_kind <> 'profile' and coalesce(p.age, 18) >= 18 then x.contact end,
    p.id, x.invite, x.score
  from x left join profiles p on p.user_id = x.user_id
  where sent or got or (x.visible and x.me_visible and (x.score is not null or x.invite))
  order by x.score desc nulls last, x.name limit 100
$$;

create or replace function public.twin_requests()
returns table (link_id uuid, name text, town text, word text)
language sql stable security definer set search_path = public as $$
  select t.link_id, t.name, case when (select age from profiles where user_id = t.user_id) >= 18 then t.town end, t.word
  from twin_profiles me
  join twin_connects c on c.to_link = me.link_id
  join twin_profiles t on t.user_id = c.from_user
  where private.same_age_group(me.user_id, t.user_id) and me.user_id = auth.uid()
    and not exists (select 1 from twin_connects x where x.from_user = me.user_id and x.to_link = t.link_id)
$$;

create or replace function public.twin_act(p_link uuid, p_action text) returns text
language plpgsql security definer set search_path = public as $$
declare me twin_profiles; them twin_profiles;
begin
  select * into me from twin_profiles where user_id = auth.uid();
  select * into them from twin_profiles where link_id = p_link;
  if me.user_id is null or them.user_id is null or me.user_id = them.user_id then return 'unavailable'; end if;
  if p_action = 'connect' then
    if not private.same_age_group(me.user_id, them.user_id) or exists (select 1 from twin_blocks where (blocker = me.user_id and blocked = them.user_id) or (blocker = them.user_id and blocked = me.user_id))
      then return 'unavailable'; end if;
    -- Only people you can actually see: they asked you, invited you, or both of you are visible.
    if not (them.visible and me.visible or them.link_id = me.invited_by or them.invited_by = me.link_id
        or exists (select 1 from twin_connects where from_user = them.user_id and to_link = me.link_id))
      then return 'unavailable'; end if;
    if (select count(*) from twin_request_log where user_id = me.user_id and created_at > now() - interval '1 day') >= 20
      then return 'limit'; end if;
    insert into twin_connects (from_user, to_link) values (me.user_id, p_link) on conflict do nothing;
    if found then insert into twin_request_log (user_id) values (me.user_id); end if;
    return 'ok';
  end if;
  if p_action not in ('remove', 'block', 'report') then return 'unavailable'; end if;
  -- remove covers cancel, decline and unfriend
  delete from twin_connects where (from_user = me.user_id and to_link = them.link_id) or (from_user = them.user_id and to_link = me.link_id);
  if p_action in ('block', 'report') then insert into twin_blocks values (me.user_id, them.user_id) on conflict do nothing; end if;
  if p_action = 'report' then insert into twin_reports (reporter, reported) values (me.user_id, them.user_id) on conflict do nothing; end if;
  return 'ok';
end $$;

-- Drop stored matches that cross the age groups.
delete from public.twin_matches where not private.same_age_group(user_id, other_id);
