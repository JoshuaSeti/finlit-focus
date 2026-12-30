create table if not exists public.community_posts (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  parent_id uuid references public.community_posts(id) on delete cascade,
  wall text not null check (wall in ('ask','wins')),
  body text not null check (length(trim(body)) between 2 and 600),
  live boolean not null default false,
  created_at timestamptz not null default now()
);
create table if not exists public.community_marks (
  post_id uuid references public.community_posts(id) on delete cascade,
  user_id uuid references auth.users(id) on delete cascade,
  kind text check (kind in ('helped','report')),
  primary key (post_id, user_id, kind)
);
alter table public.community_posts enable row level security;
alter table public.community_marks enable row level security;
revoke all on public.community_posts, public.community_marks from anon, authenticated;

create or replace function public.community_feed(p_wall text)
returns table (id uuid, parent_id uuid, author uuid, name text, body text, live boolean, created_at timestamptz, helped bigint, mine boolean, moderator boolean)
language sql stable security definer set search_path = public as $$
  select c.id, c.parent_id, c.user_id, coalesce(split_part(trim(t.name), ' ', 1), 'Member'), c.body, c.live, c.created_at,
    (select count(*) from community_marks m where m.post_id = c.id and m.kind = 'helped'),
    c.user_id = auth.uid(), private.is_admin(auth.uid())
  from community_posts c left join twin_profiles t on t.user_id = c.user_id
  where auth.uid() is not null and c.wall = p_wall
    and (c.live or c.user_id = auth.uid() or private.is_admin(auth.uid()))
    and not exists (select 1 from twin_blocks b where (b.blocker = auth.uid() and b.blocked = c.user_id) or (b.blocker = c.user_id and b.blocked = auth.uid()))
  order by c.created_at desc limit 200
$$;

-- First posts, links and phone numbers wait for a moderator.
create or replace function public.community_post(p_wall text, p_body text, p_parent uuid default null) returns text
language plpgsql security definer set search_path = public as $$
declare ok boolean;
begin
  if auth.uid() is null then return 'unavailable'; end if;
  if (select count(*) from community_posts where user_id = auth.uid() and created_at > now() - interval '1 day') >= 20 then return 'limit'; end if;
  if p_parent is not null and not exists (select 1 from community_posts where id = p_parent and live and parent_id is null and wall = p_wall) then return 'unavailable'; end if;
  ok := exists (select 1 from community_posts where user_id = auth.uid() and live)
    and p_body !~* '(https?:|www\.|[a-z0-9-]+\.(com|org|net|zm|io|me|co)|([0-9][ -]?){9})';
  insert into community_posts (user_id, wall, body, parent_id, live) values (auth.uid(), p_wall, trim(p_body), p_parent, ok);
  return case when ok then 'live' else 'pending' end;
end $$;

create or replace function public.community_act(p_post uuid, p_action text) returns void
language plpgsql security definer set search_path = public as $$
begin
  if auth.uid() is null then return; end if;
  if p_action in ('helped','report') then
    insert into community_marks values (p_post, auth.uid(), p_action) on conflict do nothing;
    if (select count(*) from community_marks where post_id = p_post and kind = 'report') >= 3 then
      update community_posts set live = false where id = p_post; end if;
  elsif p_action = 'approve' and private.is_admin(auth.uid()) then
    update community_posts set live = true where id = p_post;
    delete from community_marks where post_id = p_post and kind = 'report';
  elsif p_action = 'remove' then
    delete from community_posts where id = p_post and (user_id = auth.uid() or private.is_admin(auth.uid()));
  end if;
end $$;
revoke execute on function public.community_feed(text), public.community_post(text,text,uuid), public.community_act(uuid,text) from public, anon;
grant execute on function public.community_feed(text), public.community_post(text,text,uuid), public.community_act(uuid,text) to authenticated;
