create table if not exists public.funnel_events (
  visitor uuid not null, step text not null check (step in ('opened','finished','account')),
  user_id uuid, created_at timestamptz not null default now(), primary key (visitor, step));
alter table public.funnel_events enable row level security;
revoke all on public.funnel_events from anon, authenticated;

create or replace function public.track_step(p_visitor uuid, p_step text) returns void
language sql security definer set search_path = public as $$
  insert into funnel_events (visitor, step, user_id) values (p_visitor, p_step, auth.uid()) on conflict do nothing
$$;
grant execute on function public.track_step(uuid, text) to anon, authenticated;

create or replace function public.admin_growth() returns jsonb
language plpgsql stable security definer set search_path = public as $$
declare today date := (now() at time zone 'Africa/Lusaka')::date;
begin
  if not private.is_admin(auth.uid()) then raise exception 'not allowed'; end if;
  return jsonb_build_object(
  'funnel', (with v as (select visitor from funnel_events where step = 'opened' and created_at > now() - interval '30 days'),
     f as (select e.* from funnel_events e join v using (visitor)),
     a as (select distinct on (user_id) user_id, created_at from f where step = 'account' and user_id is not null order by user_id, created_at)
    select jsonb_build_array(
      (select count(*) from v),
      (select count(*) from f where step = 'finished'),
      (select count(*) from a),
      (select count(*) from a where exists (select 1 from module_progress m where m.user_id = a.user_id)),
      (select count(*) from a where exists (select 1 from learner_activity l where l.user_id = a.user_id
         and (l.hour at time zone 'Africa/Lusaka')::date > (a.created_at at time zone 'Africa/Lusaka')::date)))),
  'retention', coalesce((with first as (select min((hour at time zone 'Africa/Lusaka')::date) d from learner_activity),
     u as (select p.user_id, (p.created_at at time zone 'Africa/Lusaka')::date joined from profiles p, first
           where (p.created_at at time zone 'Africa/Lusaka')::date >= greatest(first.d, today - 56)
             and not exists (select 1 from user_roles r where r.user_id = p.user_id)),
     d as (select distinct user_id, (hour at time zone 'Africa/Lusaka')::date as day from learner_activity),
     r as (select date_trunc('week', joined)::date as week, joined,
       exists (select 1 from d where d.user_id = u.user_id and day = joined + 1) d1,
       exists (select 1 from d where d.user_id = u.user_id and day between joined + 7 and joined + 13) d7,
       exists (select 1 from d where d.user_id = u.user_id and day between joined + 30 and joined + 36) d30 from u)
    -- only people whose whole window has passed are counted
    select jsonb_agg(x order by x.week desc) from (select week, count(*) joined,
       round(100.0 * count(*) filter (where d1 and joined + 1 < today) / nullif(count(*) filter (where joined + 1 < today), 0)) d1,
       round(100.0 * count(*) filter (where d7 and joined + 13 < today) / nullif(count(*) filter (where joined + 13 < today), 0)) d7,
       round(100.0 * count(*) filter (where d30 and joined + 36 < today) / nullif(count(*) filter (where joined + 36 < today), 0)) d30
     from r group by week) x), '[]'),
  'attention', coalesce((select jsonb_agg(x) from (
     select coalesce(nullif(p.display_name, ''), p.full_name) as name, c.phone,
       case when s.last_active_date = today - 1 then 'Streak of ' || s.current_streak || ' ends tonight'
            else 'Quiet since ' || to_char(s.last_active_date, 'DD Mon') end reason,
       coalesce(c.opted_out_at is null and c.last_inbound_at > now() - interval '23 hours', false) reachable
     from learner_streaks s join profiles p on p.user_id = s.user_id left join whatsapp_contacts c on c.user_id = s.user_id
     where (s.last_active_date = today - 1 and s.current_streak > 1) or s.last_active_date between today - 30 and today - 7
     order by (s.last_active_date = today - 1) desc, s.last_active_date desc limit 50) x), '[]'),
  'failed', (select count(*) from whatsapp_outbound where error is not null and created_at > now() - interval '7 days'));
end $$;
revoke execute on function public.admin_growth() from public, anon;
grant execute on function public.admin_growth() to authenticated;
