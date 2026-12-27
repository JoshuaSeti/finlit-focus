create table if not exists public.privacy_consents (
  visitor uuid not null, version text not null, user_id uuid, created_at timestamptz not null default now(),
  primary key (visitor, version));
alter table public.privacy_consents enable row level security;
revoke all on public.privacy_consents from anon, authenticated;
create or replace function public.record_consent(p_visitor uuid, p_version text) returns void
language sql security definer set search_path = public as $$
  insert into privacy_consents (visitor, version, user_id) values (p_visitor, left(p_version, 20), auth.uid()) on conflict do nothing
$$;
grant execute on function public.record_consent(uuid, text) to anon, authenticated;
alter table public.whatsapp_contacts add column if not exists privacy_accepted_at timestamptz;
