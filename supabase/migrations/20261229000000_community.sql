create table if not exists public.twin_interests (
  user_id uuid primary key references auth.users(id) on delete cascade,
  picks text[] not null default '{}'
    check (cardinality(picks) <= 5 and picks <@ array['business','farming','tech','fashion','food','sport','music','investing','saving','art']));
create table if not exists public.room_votes (
  user_id uuid not null references auth.users(id) on delete cascade,
  week date not null, choice int not null check (choice between 0 and 3),
  primary key (user_id, week));
alter table public.twin_interests enable row level security;
alter table public.room_votes enable row level security;
revoke all on public.room_votes from anon, authenticated;
grant select, insert, update on public.twin_interests to authenticated;
create policy "own interests" on public.twin_interests for all to authenticated
  using (auth.uid() = user_id) with check (auth.uid() = user_id);

create or replace function public.room_state(p_choice int default null) returns json
language plpgsql security definer set search_path = public as $$
declare w date := date_trunc('week', now() at time zone 'Africa/Lusaka')::date; mine int; total int; counts int[];
begin
  if auth.uid() is null then return null; end if;
  if p_choice is not null then
    insert into room_votes values (auth.uid(), w, p_choice) on conflict do nothing;
  end if;
  select choice into mine from room_votes where user_id = auth.uid() and week = w;
  select count(*) into total from room_votes where week = w;
  if mine is not null and total >= 5 then
    select array_agg((select count(*) from room_votes v where v.week = w and v.choice = i) order by i)
      into counts from generate_series(0, 3) i;
  end if;
  return json_build_object('week', w, 'mine', mine, 'total', total, 'counts', counts);
end $$;

-- Strangers are suggested only between visible people whose age is recorded as 18 or over.
create or replace function public.circle_people()
returns table (link_id uuid, name text, town text, word text, shared text[])
language sql stable security definer set search_path = public as $$
  select t.link_id, t.name, t.town, t.word,
    array(select unnest(i.picks) intersect select unnest(mi.picks))
  from twin_profiles me
  join profiles mp on mp.user_id = me.user_id and mp.age >= 18
  join twin_interests mi on mi.user_id = me.user_id
  join twin_profiles t on t.user_id <> me.user_id and t.visible
  join profiles p on p.user_id = t.user_id and p.age >= 18
  join twin_interests i on i.user_id = t.user_id and i.picks && mi.picks
  where me.user_id = auth.uid() and me.visible
    and not exists (select 1 from twin_blocks b where (b.blocker = me.user_id and b.blocked = t.user_id) or (b.blocker = t.user_id and b.blocked = me.user_id))
    and not exists (select 1 from twin_connects c where (c.from_user = me.user_id and c.to_link = t.link_id) or (c.from_user = t.user_id and c.to_link = me.link_id))
  order by cardinality(array(select unnest(i.picks) intersect select unnest(mi.picks))) desc, random()
  limit 10
$$;
revoke execute on function public.room_state(int), public.circle_people() from public, anon;
grant execute on function public.room_state(int), public.circle_people() to authenticated;
