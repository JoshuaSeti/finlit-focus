-- Private: only the person and admins can see a date of birth.
create table public.birthdays (
  user_id uuid primary key references auth.users(id) on delete cascade,
  dob date not null check (dob between '1920-01-01' and current_date - interval '5 years')
);
alter table public.birthdays enable row level security;
create policy "read own" on public.birthdays for select using (user_id = auth.uid() or private.is_admin(auth.uid()));
create policy "add own once" on public.birthdays for insert with check (user_id = auth.uid());
create policy "admin fix" on public.birthdays for all using (private.is_admin(auth.uid())) with check (private.is_admin(auth.uid()));

create or replace function public.lock_age() returns trigger language plpgsql security definer set search_path = public as $$
begin
  if old.age is not null and auth.uid() = old.user_id and not private.is_admin(auth.uid())
     and coalesce(current_setting('finlit.dob', true), '') <> '1' then new.age := old.age; end if;
  return new;
end $$;

-- A birthday can't be used to move between the under-18 and adult groups.
create or replace function public.check_birthday() returns trigger language plpgsql security definer set search_path = public as $$
declare a int;
begin
  select age into a from profiles where user_id = new.user_id;
  if a is not null and auth.uid() = new.user_id and (a < 18) <> (date_part('year', age(new.dob)) < 18) then
    raise exception 'age_mismatch';
  end if;
  return new;
end $$;
create trigger check_birthday before insert on public.birthdays for each row execute function public.check_birthday();

-- Keeps age true as birthdays pass.
create or replace function public.refresh_my_age() returns void language plpgsql security definer set search_path = public as $$
begin
  perform set_config('finlit.dob', '1', true);
  update profiles p set age = date_part('year', age(b.dob)) from birthdays b
    where b.user_id = auth.uid() and p.user_id = b.user_id and p.age is distinct from date_part('year', age(b.dob))::int;
  perform set_config('finlit.dob', '', true);
end $$;
revoke execute on function public.refresh_my_age() from public, anon;
grant execute on function public.refresh_my_age() to authenticated;
