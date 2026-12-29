create table if not exists public.fin_checkins (
  phone text primary key,
  due_at timestamptz not null
);
alter table public.fin_checkins enable row level security;
revoke all on public.fin_checkins from anon, authenticated;
