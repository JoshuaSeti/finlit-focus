create extension if not exists pg_cron;
create extension if not exists pg_net;
alter table public.whatsapp_contacts add column if not exists human_since timestamptz, add column if not exists window_warned_at timestamptz;
alter table public.twin_connects add column if not exists notified_at timestamptz;

create or replace function public.twin_requests()
returns table (link_id uuid, name text, town text, word text)
language sql stable security definer set search_path = public as $$
  select t.link_id, t.name, t.town, t.word
  from twin_profiles me
  join twin_connects c on c.to_link = me.link_id
  join twin_profiles t on t.user_id = c.from_user
  where me.user_id = auth.uid()
    and not exists (select 1 from twin_connects x where x.from_user = me.user_id and x.to_link = t.link_id)
$$;
revoke execute on function public.twin_requests() from public, anon;
grant execute on function public.twin_requests() to authenticated;

-- Scheduler: point every job at the live project.
create schema if not exists private;
create table if not exists private.job_tokens (name text primary key, token text not null default encode(gen_random_bytes(32), 'hex'));
insert into private.job_tokens (name) values ('whatsapp-reminders') on conflict do nothing;
create or replace function public.check_job_token(p_name text, p_token text) returns boolean
language sql stable security definer set search_path = public, private as $$
  select exists (select 1 from private.job_tokens where name = p_name and token = p_token)
$$;
revoke execute on function public.check_job_token(text, text) from public, anon, authenticated;
grant execute on function public.check_job_token(text, text) to service_role;

select cron.alter_job(jobid, command := replace(command, 'jznoczszgcvusizcpzhc', 'dwpwtqquwggzuuyiomge'))
from cron.job where command like '%jznoczszgcvusizcpzhc%';

select cron.schedule(j.name, j.every, format($c$
  select net.http_post(
    url := 'https://dwpwtqquwggzuuyiomge.supabase.co/functions/v1/whatsapp-reminders',
    headers := jsonb_build_object('Content-Type','application/json','x-job-token',(select token from private.job_tokens where name = 'whatsapp-reminders')),
    body := %L::jsonb)
$c$, j.body))
from (values ('finlit-whatsapp-reminders', '0 * * * *', '{}'), ('finlit-fin-window', '*/5 * * * *', '{"task":"window"}')) as j(name, every, body);
