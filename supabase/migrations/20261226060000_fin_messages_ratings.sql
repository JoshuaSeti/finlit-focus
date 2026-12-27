create table if not exists public.fin_messages (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null, channel text not null default 'web', role text not null, content text not null,
  interaction_id text, sources jsonb, created_at timestamptz not null default now());
alter table public.fin_messages add column if not exists rating smallint check (rating in (-1, 1));
alter table public.fin_messages enable row level security;
create index if not exists fin_messages_user_idx on public.fin_messages (user_id, created_at desc);

-- Rates the answer just shown. Guests are matched by the exact text, which only they were shown.
create or replace function public.rate_fin(p_reply text, p_good boolean) returns void
language sql security definer set search_path = public as $$
  update fin_messages set rating = case when p_good then 1 else -1 end where id = (
    select id from fin_messages where role = 'assistant' and length(p_reply) >= 12 and strpos(content, p_reply) > 0
      and created_at > now() - interval '1 day' and (auth.uid() is null or user_id = auth.uid())
    order by created_at desc limit 1)
$$;
grant execute on function public.rate_fin(text, boolean) to anon, authenticated;

create or replace function public.admin_fin_review() returns jsonb
language plpgsql stable security definer set search_path = public as $$
begin
  if not private.is_admin(auth.uid()) then raise exception 'not allowed'; end if;
  return jsonb_build_object(
    'totals', (select jsonb_build_object('answers', count(*), 'up', count(*) filter (where rating = 1), 'down', count(*) filter (where rating = -1))
               from fin_messages where role = 'assistant' and created_at > now() - interval '30 days'),
    'handoffs', (select count(*) from whatsapp_outbound where kind = 'handoff' and created_at > now() - interval '30 days'),
    'bad', coalesce((select jsonb_agg(x) from (select a.created_at, a.channel, a.content answer,
        (select q.content from fin_messages q where q.user_id = a.user_id and q.channel = a.channel and q.role = 'user'
          and q.created_at <= a.created_at order by q.created_at desc limit 1) question
      from fin_messages a where a.rating = -1 order by a.created_at desc limit 50) x), '[]'),
    'common', coalesce((select jsonb_agg(x) from (select lower(trim(content)) question, count(*) n from fin_messages
      where role = 'user' and created_at > now() - interval '30 days' group by 1 having count(*) > 1 order by 2 desc limit 15) x), '[]'));
end $$;
revoke execute on function public.admin_fin_review() from public, anon;
grant execute on function public.admin_fin_review() to authenticated;
