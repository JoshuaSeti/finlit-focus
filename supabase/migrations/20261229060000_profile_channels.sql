create table if not exists public.profile_channels (
  user_id uuid primary key references auth.users(id) on delete cascade,
  channels jsonb not null default '{}' check (length(channels::text) < 1500)
);
alter table public.profile_channels enable row level security;
revoke all on public.profile_channels from anon;
grant select, insert, update, delete on public.profile_channels to authenticated;
drop policy if exists "own channels" on public.profile_channels;
create policy "own channels" on public.profile_channels for all to authenticated
  using (auth.uid() = user_id) with check (auth.uid() = user_id);

-- Channels are shown only between members recorded as 18 or over, never to people who blocked each other.
create or replace function public.get_channels(p_id uuid) returns jsonb
language sql stable security definer set search_path = public as $$
  select c.channels from profile_channels c
  join profiles o on o.user_id = c.user_id and o.age >= 18
  where (c.user_id = p_id or c.user_id = (select user_id from twin_signouts where wall_id = p_id and on_wall limit 1))
    and exists (select 1 from profiles v where v.user_id = auth.uid() and v.age >= 18)
    and not exists (select 1 from twin_blocks b where (b.blocker = auth.uid() and b.blocked = c.user_id) or (b.blocker = c.user_id and b.blocked = auth.uid()))
  limit 1
$$;
revoke execute on function public.get_channels(uuid) from public, anon;
grant execute on function public.get_channels(uuid) to authenticated;
