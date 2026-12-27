create table if not exists public.twin_signouts (
  user_id uuid not null references auth.users(id) on delete cascade,
  year int not null,
  name text not null check (char_length(name) <= 40),
  word text not null,
  signature text check (char_length(signature) <= 200000 and signature like 'data:image/png;base64,%'),
  created_at timestamptz not null default now(),
  primary key (user_id, year));
alter table public.twin_signouts enable row level security;
grant select, insert, update, delete on public.twin_signouts to authenticated;
drop policy if exists "own signouts" on public.twin_signouts;
create policy "own signouts" on public.twin_signouts for all to authenticated
  using (auth.uid() = user_id) with check (auth.uid() = user_id);
alter table public.twin_signouts add column if not exists name_color text check (name_color ~ '^#[0-9A-Fa-f]{6}$');
