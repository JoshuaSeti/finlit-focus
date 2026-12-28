create table if not exists public.referral_codes (
  user_id uuid primary key references auth.users(id) on delete cascade,
  code text not null unique default upper(substr(replace(gen_random_uuid()::text, '-', ''), 1, 6)),
  rewarded_at timestamptz, notified_at timestamptz);
create table if not exists public.referrals (
  referred uuid primary key references auth.users(id) on delete cascade,
  referrer uuid not null references auth.users(id) on delete cascade,
  qualified_at timestamptz, check (referred <> referrer));
alter table public.referral_codes enable row level security;
alter table public.referrals enable row level security;
revoke all on public.referral_codes, public.referrals from anon, authenticated;

-- A friend counts once they have connected WhatsApp AND started a lesson. Five friends unlock 30 days, once.
create or replace function public.referral_check(p_user uuid) returns void
language plpgsql security definer set search_path = public as $$
declare r uuid;
begin
  update referrals set qualified_at = now() where referred = p_user and qualified_at is null
    and exists (select 1 from module_progress m where m.user_id = p_user)
    and exists (select 1 from whatsapp_contacts c where c.user_id = p_user and c.confirmed_at is not null)
  returning referrer into r;
  if r is null or (select count(*) from referrals where referrer = r and qualified_at is not null) < 5 then return; end if;
  update referral_codes set rewarded_at = now() where user_id = r and rewarded_at is null;
  if not found then return; end if;
  update lesson_access set expires_at = greatest(expires_at, now()) + interval '30 days' where user_id = r;
  if not found then
    insert into lesson_access (user_id, expires_at, payment_reference) values (r, now() + interval '30 days', 'referral-reward');
  end if;
end $$;
create or replace function public.referral_on_change() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  if new.user_id is not null then
    begin perform referral_check(new.user_id);
    exception when others then raise warning 'referral check: %', sqlerrm; -- never block a lesson or a message
    end;
  end if;
  return null;
end $$;
drop trigger if exists referral_lesson on public.module_progress;
create trigger referral_lesson after insert on public.module_progress for each row execute function public.referral_on_change();
drop trigger if exists referral_whatsapp on public.whatsapp_contacts;
create trigger referral_whatsapp after insert or update of user_id, confirmed_at on public.whatsapp_contacts for each row execute function public.referral_on_change();

create or replace function public.referral_summary(p_user uuid) returns jsonb
language plpgsql security definer set search_path = public as $$
declare c referral_codes;
begin
  insert into referral_codes (user_id) values (p_user) on conflict (user_id) do nothing;
  select * into c from referral_codes where user_id = p_user;
  return jsonb_build_object('code', c.code, 'rewarded', c.rewarded_at is not null,
    'count', (select count(*) from referrals where referrer = p_user and qualified_at is not null));
end $$;
create or replace function public.my_referral() returns jsonb language sql security definer set search_path = public as $$
  select case when auth.uid() is not null then referral_summary(auth.uid()) end $$;
-- Only brand-new accounts can be claimed.
create or replace function public.claim_referral(p_code text) returns void
language plpgsql security definer set search_path = public as $$
begin
  insert into referrals (referred, referrer)
  select u.id, c.user_id from auth.users u, referral_codes c
  where u.id = auth.uid() and u.created_at > now() - interval '1 day' and c.code = upper(p_code) and c.user_id <> u.id
  on conflict do nothing;
  perform referral_check(auth.uid());
end $$;
revoke execute on function public.referral_check(uuid), public.referral_summary(uuid), public.my_referral(), public.claim_referral(text) from public, anon, authenticated;
grant execute on function public.my_referral(), public.claim_referral(text) to authenticated;
grant execute on function public.referral_summary(uuid) to service_role;

-- Card links carry a code even before the sharer has an account; it is adopted when they sign up. Offer ends at the end of 5 January 2027.
alter table public.referrals add column if not exists code text;
alter table public.referrals alter column referrer drop not null;

create or replace function public.referral_reward(r uuid) returns void
language plpgsql security definer set search_path = public as $$
begin
  if r is null or now() >= timestamptz '2027-01-06 00:00+02'
     or (select count(*) from referrals where referrer = r and qualified_at < timestamptz '2027-01-06 00:00+02') < 5 then return; end if;
  update referral_codes set rewarded_at = now() where user_id = r and rewarded_at is null;
  if not found then return; end if;
  update lesson_access set expires_at = greatest(expires_at, now()) + interval '30 days' where user_id = r;
  if not found then insert into lesson_access (user_id, expires_at, payment_reference) values (r, now() + interval '30 days', 'referral-reward'); end if;
end $$;
create or replace function public.referral_check(p_user uuid) returns void
language plpgsql security definer set search_path = public as $$
declare r uuid;
begin
  update referrals set qualified_at = now() where referred = p_user and qualified_at is null
    and exists (select 1 from module_progress m where m.user_id = p_user)
    and exists (select 1 from whatsapp_contacts c where c.user_id = p_user and c.confirmed_at is not null)
  returning referrer into r;
  perform referral_reward(r);
end $$;
drop function if exists public.my_referral();
drop function if exists public.referral_summary(uuid);
create or replace function public.referral_summary(p_user uuid, p_code text default null) returns jsonb
language plpgsql security definer set search_path = public as $$
declare c referral_codes;
begin
  if upper(p_code) ~ '^[A-Z0-9]{6}$' then
    insert into referral_codes (user_id, code) values (p_user, upper(p_code)) on conflict do nothing;
  end if;
  insert into referral_codes (user_id) values (p_user) on conflict (user_id) do nothing;
  select * into c from referral_codes where user_id = p_user;
  delete from referrals where referred = p_user and code = c.code;
  update referrals set referrer = p_user where code = c.code and referrer is null;
  perform referral_reward(p_user);
  select * into c from referral_codes where user_id = p_user;
  return jsonb_build_object('code', c.code, 'rewarded', c.rewarded_at is not null,
    'count', (select count(*) from referrals where referrer = p_user and qualified_at < timestamptz '2027-01-06 00:00+02'));
end $$;
create or replace function public.my_referral(p_code text default null) returns jsonb language sql security definer set search_path = public as $$
  select case when auth.uid() is not null then referral_summary(auth.uid(), p_code) end $$;
create or replace function public.claim_referral(p_code text) returns void
language plpgsql security definer set search_path = public as $$
begin
  if upper(p_code) !~ '^[A-Z0-9]{6}$' then return; end if;
  insert into referrals (referred, code, referrer)
  select u.id, upper(p_code), (select user_id from referral_codes where code = upper(p_code))
  from auth.users u
  where u.id = auth.uid() and u.created_at > now() - interval '1 day'
    and not exists (select 1 from referral_codes mine where mine.user_id = u.id and mine.code = upper(p_code))
  on conflict do nothing;
  perform referral_check(auth.uid());
end $$;
revoke execute on function public.referral_reward(uuid), public.referral_check(uuid), public.referral_summary(uuid, text), public.my_referral(text), public.claim_referral(text) from public, anon, authenticated;
grant execute on function public.my_referral(text), public.claim_referral(text) to authenticated;
grant execute on function public.referral_summary(uuid, text) to service_role;
