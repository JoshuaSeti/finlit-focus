-- One friend list: learner_friends. A twin request becomes a friendship when both sides connect.
create or replace function public.twin_friend_sync() returns trigger
language plpgsql security definer set search_path = public as $$
declare a uuid; b uuid;
begin
  if tg_op = 'INSERT' then a := new.from_user; select user_id into b from twin_profiles where link_id = new.to_link;
  else a := old.from_user; select user_id into b from twin_profiles where link_id = old.to_link; end if;
  if b is null then return null; end if;
  if tg_op = 'DELETE' then
    delete from learner_friends where (user_id = a and friend_id = b) or (user_id = b and friend_id = a);
  elsif exists (select 1 from twin_connects c join twin_profiles t on t.link_id = c.to_link where c.from_user = b and t.user_id = a) then
    insert into learner_friends (user_id, friend_id) values (a, b), (b, a) on conflict do nothing;
  end if;
  return null;
end $$;
drop trigger if exists twin_friend_sync on public.twin_connects;
create trigger twin_friend_sync after insert or delete on public.twin_connects for each row execute function public.twin_friend_sync();

-- Blocking also applies to invite links and profile pages.
create or replace function public.friend_block_guard() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  if tg_table_name = 'twin_blocks' then
    delete from learner_friends where (user_id = new.blocker and friend_id = new.blocked) or (user_id = new.blocked and friend_id = new.blocker);
    return null;
  end if;
  if exists (select 1 from twin_blocks where (blocker = new.user_id and blocked = new.friend_id) or (blocker = new.friend_id and blocked = new.user_id))
    then return null; end if;
  return new;
end $$;
drop trigger if exists friend_block_guard on public.learner_friends;
create trigger friend_block_guard before insert on public.learner_friends for each row execute function public.friend_block_guard();
drop trigger if exists friend_block_clean on public.twin_blocks;
create trigger friend_block_clean after insert on public.twin_blocks for each row execute function public.friend_block_guard();

insert into learner_friends (user_id, friend_id)
select c.from_user, t.user_id from twin_connects c join twin_profiles t on t.link_id = c.to_link
join twin_profiles me on me.user_id = c.from_user
where exists (select 1 from twin_connects d where d.from_user = t.user_id and d.to_link = me.link_id)
on conflict do nothing;

alter table public.twin_reports add column if not exists resolved_at timestamptz;
create or replace function public.admin_twin_reports(p_resolve uuid default null)
returns table (id uuid, created_at timestamptz, reporter text, reported text, reported_email text, resolved_at timestamptz)
language plpgsql security definer set search_path = public as $$
begin
  if not private.is_admin(auth.uid()) then raise exception 'not allowed'; end if;
  update twin_reports r set resolved_at = now() where r.id = p_resolve;
  return query select r.id, r.created_at, a.full_name, b.full_name, b.email, r.resolved_at
    from twin_reports r left join profiles a on a.user_id = r.reporter left join profiles b on b.user_id = r.reported
    order by r.resolved_at nulls first, r.created_at desc limit 200;
end $$;

-- Active times: one row per person per hour of use.
create table if not exists public.learner_activity (user_id uuid not null, hour timestamptz not null, primary key (user_id, hour));
alter table public.learner_activity enable row level security;
revoke all on public.learner_activity from anon, authenticated;
create or replace function public.ping_activity() returns void language sql security definer set search_path = public as $$
  insert into learner_activity select auth.uid(), date_trunc('hour', now()) where auth.uid() is not null on conflict do nothing
$$;

create or replace function public.admin_audience() returns jsonb
language plpgsql stable security definer set search_path = public as $$
begin
  if not private.is_admin(auth.uid()) then raise exception 'not allowed'; end if;
  return (with l as (select * from profiles p where not exists (select 1 from user_roles r where r.user_id = p.user_id))
  select jsonb_build_object(
    'genders', (select coalesce(jsonb_object_agg(user_id, gender), '{}') from l where gender is not null),
    'gender', (select coalesce(jsonb_object_agg(k, n), '{}') from (select coalesce(gender, 'Not given') k, count(*) n from l group by 1) x),
    'age', (select coalesce(jsonb_object_agg(k, n), '{}') from (select case when age is null then 'Not given' when age < 18 then 'Under 18'
             when age < 25 then '18–24' when age < 35 then '25–34' else '35+' end k, count(*) n from l group by 1) x),
    'town', (select coalesce(jsonb_object_agg(k, n), '{}') from (select coalesce(nullif(initcap(trim(town)), ''), 'Not given') k, count(*) n from l group by 1 order by 2 desc limit 8) x),
    'hour', (select coalesce(jsonb_object_agg(k, n), '{}') from (select to_char(hour at time zone 'Africa/Lusaka', 'HH24') k, count(*) n
             from learner_activity where hour > now() - interval '30 days' and user_id in (select user_id from l) group by 1) x),
    'day', (select coalesce(jsonb_object_agg(k, n), '{}') from (select to_char(hour at time zone 'Africa/Lusaka', 'ID') k, count(distinct (user_id, (hour at time zone 'Africa/Lusaka')::date)) n
             from learner_activity where hour > now() - interval '30 days' and user_id in (select user_id from l) group by 1) x)));
end $$;
revoke execute on function public.admin_twin_reports(uuid), public.admin_audience(), public.ping_activity() from public, anon;
grant execute on function public.admin_twin_reports(uuid), public.admin_audience(), public.ping_activity() to authenticated;
