create table if not exists public.twin_blocks (
  blocker uuid not null references auth.users(id) on delete cascade,
  blocked uuid not null references auth.users(id) on delete cascade,
  primary key (blocker, blocked));
create table if not exists public.twin_reports (
  id uuid primary key default gen_random_uuid(),
  reporter uuid not null, reported uuid not null, created_at timestamptz not null default now(),
  unique (reporter, reported));
create table if not exists public.twin_request_log (user_id uuid not null, created_at timestamptz not null default now());
alter table public.twin_blocks enable row level security;
alter table public.twin_reports enable row level security;
alter table public.twin_request_log enable row level security;
revoke all on public.twin_blocks, public.twin_reports, public.twin_request_log from anon, authenticated;
-- Every change to a connection now goes through twin_act, so the rules cannot be skipped from the browser.
revoke insert, update, delete on public.twin_connects from authenticated;
drop function if exists public.my_twins();
drop function if exists public.twin_requests();

create or replace function public.twin_people()
returns table (link_id uuid, name text, town text, word text, status text, contact text, profile_id uuid, invite boolean)
language sql stable security definer set search_path = public as $$
  with me as (select * from twin_profiles where user_id = auth.uid()),
  x as (
    select t.*, me.town my_town, me.visible me_visible, me.category my_category,
      exists (select 1 from twin_connects c where c.from_user = me.user_id and c.to_link = t.link_id) sent,
      exists (select 1 from twin_connects c where c.from_user = t.user_id and c.to_link = me.link_id) got,
      coalesce(t.link_id = me.invited_by or t.invited_by = me.link_id, false) invite
    from me join twin_profiles t on t.user_id <> me.user_id
    where not exists (select 1 from twin_blocks b
      where (b.blocker = me.user_id and b.blocked = t.user_id) or (b.blocker = t.user_id and b.blocked = me.user_id)))
  select x.link_id, x.name, x.town, x.word,
    case when sent and got then 'friends' when got then 'incoming' when sent then 'sent' else 'new' end,
    case when sent and got and x.share_kind <> 'profile' and coalesce(p.age, 18) >= 18 then x.contact end,
    p.id, x.invite
  from x left join profiles p on p.user_id = x.user_id
  where sent or got or (x.visible and x.me_visible and (x.category = x.my_category or x.invite))
  order by x.invite desc, (x.town = x.my_town) desc, x.name
  limit 100
$$;

create or replace function public.twin_act(p_link uuid, p_action text) returns text
language plpgsql security definer set search_path = public as $$
declare me twin_profiles; them twin_profiles;
begin
  select * into me from twin_profiles where user_id = auth.uid();
  select * into them from twin_profiles where link_id = p_link;
  if me.user_id is null or them.user_id is null or me.user_id = them.user_id then return 'unavailable'; end if;
  if p_action = 'connect' then
    if exists (select 1 from twin_blocks where (blocker = me.user_id and blocked = them.user_id) or (blocker = them.user_id and blocked = me.user_id))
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
revoke execute on function public.twin_people(), public.twin_act(uuid, text) from public, anon;
grant execute on function public.twin_people(), public.twin_act(uuid, text) to authenticated;
