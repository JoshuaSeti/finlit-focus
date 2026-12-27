create table if not exists public.twin_profiles (
  user_id uuid primary key references auth.users(id) on delete cascade,
  link_id uuid not null unique default gen_random_uuid(),
  invited_by uuid,
  name text not null check (char_length(name) between 1 and 40),
  town text not null check (char_length(town) <= 40),
  word text not null,
  category text not null,
  visible boolean not null default false,
  share_kind text not null default 'profile' check (share_kind in ('profile','phone','social')),
  contact text check (char_length(contact) <= 80)
);
alter table public.twin_profiles drop column if exists adult cascade;
alter table public.twin_profiles enable row level security;
grant select, insert, update, delete on public.twin_profiles to authenticated;
drop policy if exists "own twin row" on public.twin_profiles;
create policy "own twin row" on public.twin_profiles for all to authenticated
  using (auth.uid() = user_id) with check (auth.uid() = user_id);

create table if not exists public.twin_connects (
  from_user uuid not null references auth.users(id) on delete cascade,
  to_link uuid not null,
  primary key (from_user, to_link)
);
alter table public.twin_connects enable row level security;
grant select, insert, delete on public.twin_connects to authenticated;
drop policy if exists "own connects" on public.twin_connects;
create policy "own connects" on public.twin_connects for all to authenticated
  using (auth.uid() = from_user) with check (auth.uid() = from_user);

-- Phone or social is returned only when BOTH people tapped Connect, and never for an account with an age under 18.
drop function if exists public.my_twins();
create function public.my_twins()
returns table (name text, town text, word text, contact text, profile_id uuid, invite boolean, link_id uuid, requested boolean)
language sql stable security definer set search_path = public as $$
  select t.name, t.town, t.word,
         case when t.share_kind <> 'profile' and coalesce(p.age, 18) >= 18
               and exists (select 1 from twin_connects a where a.from_user = me.user_id and a.to_link = t.link_id)
               and exists (select 1 from twin_connects b where b.from_user = t.user_id and b.to_link = me.link_id)
              then t.contact end,
         p.id,
         coalesce(t.link_id = me.invited_by or t.invited_by = me.link_id, false),
         t.link_id,
         exists (select 1 from twin_connects a where a.from_user = me.user_id and a.to_link = t.link_id)
  from twin_profiles me
  join twin_profiles t on t.user_id <> me.user_id and t.visible
   and (t.category = me.category or t.link_id = me.invited_by or t.invited_by = me.link_id)
  left join profiles p on p.user_id = t.user_id
  where me.user_id = auth.uid() and me.visible
  order by 6 desc, (t.town = me.town) desc
  limit 30
$$;
revoke execute on function public.my_twins() from public, anon;
grant execute on function public.my_twins() to authenticated;

-- One-time codes that link a WhatsApp number to an account (written by whatsapp-link, redeemed by whatsapp-webhook).
create table if not exists public.whatsapp_link_tokens (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  token_hash text not null unique,
  expected_phone text not null,
  purpose text,
  expires_at timestamptz not null
);
alter table public.whatsapp_link_tokens enable row level security;
revoke all on public.whatsapp_link_tokens from anon, authenticated;
