-- Only admins decide who leads which club, so a leader cannot join another club's records.
create table public.club_leaders (
  user_id uuid primary key references auth.users(id) on delete cascade,
  club text not null
);
alter table public.club_leaders enable row level security;
create policy "own or admin read" on public.club_leaders for select
  using (user_id = auth.uid() or private.is_admin(auth.uid()));
create policy "admin manage" on public.club_leaders for all
  using (private.is_admin(auth.uid()))
  with check (private.is_admin(auth.uid()));

create table public.club_records (
  id uuid primary key default gen_random_uuid(),
  club text not null,
  kind text not null check (kind in ('sessions','plan','members','handover')),
  data jsonb not null,
  created_at timestamptz not null default now()
);
alter table public.club_records enable row level security;
create policy "club or admin" on public.club_records for all
  using (private.is_admin(auth.uid())
    or (private.is_facilitator(auth.uid()) and club in (select l.club from public.club_leaders l where l.user_id = auth.uid())))
  with check (private.is_admin(auth.uid())
    or (private.is_facilitator(auth.uid()) and club in (select l.club from public.club_leaders l where l.user_id = auth.uid())));
