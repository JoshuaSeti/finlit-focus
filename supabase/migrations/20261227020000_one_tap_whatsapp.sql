create table if not exists public.twin_wa_codes (
  user_id uuid primary key references auth.users(id) on delete cascade,
  code text not null unique, expires_at timestamptz not null);
alter table public.twin_wa_codes enable row level security;
revoke all on public.twin_wa_codes from anon, authenticated;

-- Gives the signed-in person a code for their first WhatsApp message, and says whether they are already connected.
create or replace function public.twin_wa_start() returns jsonb
language plpgsql security definer set search_path = public as $$
declare c text;
begin
  if auth.uid() is null then raise exception 'Sign in first'; end if;
  insert into twin_wa_codes (user_id, code, expires_at)
  values (auth.uid(), 'TW-' || upper(substr(replace(gen_random_uuid()::text, '-', ''), 1, 10)), now() + interval '1 day')
  on conflict (user_id) do update set
    code = case when twin_wa_codes.expires_at < now() then excluded.code else twin_wa_codes.code end,
    expires_at = excluded.expires_at
  returning code into c;
  return jsonb_build_object('code', c, 'linked', exists (select 1 from whatsapp_contacts
    where user_id = auth.uid() and confirmed_at is not null and opted_out_at is null));
end $$;
revoke execute on function public.twin_wa_start() from public, anon;
grant execute on function public.twin_wa_start() to authenticated;
