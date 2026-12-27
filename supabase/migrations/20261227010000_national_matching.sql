alter table public.twin_profiles add column if not exists code text,
  add column if not exists save_pct int, add column if not exists risk_pct int, add column if not exists share_pct int;
create table if not exists public.twin_matches (
  user_id uuid not null references auth.users(id) on delete cascade,
  other_id uuid not null references auth.users(id) on delete cascade,
  score int not null, notified_at timestamptz, primary key (user_id, other_id));
alter table public.twin_matches enable row level security;
revoke all on public.twin_matches from anon, authenticated;

-- Each time someone saves, pair them with their five closest people nationwide (75% or better).
create or replace function public.twin_find_matches() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  if not new.visible or new.code is null or coalesce((select age from profiles where user_id = new.user_id), 18) < 18 then return null; end if;
  with best as (
    select t.user_id as other, round(
        70 * (1 - (abs(t.save_pct - new.save_pct) + abs(t.risk_pct - new.risk_pct) + abs(t.share_pct - new.share_pct)) / 300.0)
      + 10 * ((substr(t.code,1,1) = substr(new.code,1,1))::int + (substr(t.code,2,1) = substr(new.code,2,1))::int
            + (substr(t.code,5,1) = substr(new.code,5,1))::int))::int as score
    from twin_profiles t left join profiles p on p.user_id = t.user_id
    where t.user_id <> new.user_id and t.visible and t.code is not null and coalesce(p.age, 18) >= 18
      and not exists (select 1 from twin_blocks b where (b.blocker = new.user_id and b.blocked = t.user_id)
                                                     or (b.blocker = t.user_id and b.blocked = new.user_id))
    order by score desc, random() limit 5)
  insert into twin_matches (user_id, other_id, score)
  select new.user_id, other, score from best where score >= 75
  union all select other, new.user_id, score from best where score >= 75
  on conflict (user_id, other_id) do update set score = excluded.score;
  return null;
end $$;
drop trigger if exists twin_find_matches on public.twin_profiles;
create trigger twin_find_matches after insert or update of code, visible on public.twin_profiles
  for each row execute function public.twin_find_matches();

drop function if exists public.twin_people();
create function public.twin_people()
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
    where not exists (select 1 from twin_blocks b
      where (b.blocker = me.user_id and b.blocked = t.user_id) or (b.blocker = t.user_id and b.blocked = me.user_id)))
  select x.link_id, x.name, x.town, x.word,
    case when sent and got then 'friends' when got then 'incoming' when sent then 'sent' else 'new' end,
    case when sent and got and x.share_kind <> 'profile' and coalesce(p.age, 18) >= 18 then x.contact end,
    p.id, x.invite, x.score
  from x left join profiles p on p.user_id = x.user_id
  where sent or got or (x.visible and x.me_visible and (x.score is not null or x.invite))
  order by x.score desc nulls last, x.name limit 100
$$;
revoke execute on function public.twin_people() from public, anon;
grant execute on function public.twin_people() to authenticated;
