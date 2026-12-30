-- Community posts go up straight away. Reports still work; three hide a post.
create or replace function public.community_post(p_wall text, p_body text, p_parent uuid default null) returns text
language plpgsql security definer set search_path = public as $$
begin
  if auth.uid() is null then return 'unavailable'; end if;
  if (select count(*) from community_posts where user_id = auth.uid() and created_at > now() - interval '1 day') >= 50 then return 'limit'; end if;
  if p_parent is not null and not exists (select 1 from community_posts where id = p_parent and live and parent_id is null and wall = p_wall) then return 'unavailable'; end if;
  insert into community_posts (user_id, wall, body, parent_id, live) values (auth.uid(), p_wall, trim(p_body), p_parent, true);
  return 'live';
end $$;
update community_posts c set live = true where not live and not exists (select 1 from community_marks m where m.post_id = c.id and m.kind = 'report');

-- People who chose to be listed. A request is one side of a friendship; adding back completes it.
create or replace function public.people_list()
returns table (id uuid, name text, town text, bio text, status text)
language sql stable security definer set search_path = public as $$
  select p.id, left(coalesce(nullif(trim(p.display_name), ''), split_part(p.full_name, ' ', 1), 'Member'), 40), left(p.town, 40), left(p.bio, 140),
    case when a.user_id is not null and b.user_id is not null then 'friends' when a.user_id is not null then 'sent'
         when b.user_id is not null then 'incoming' else 'new' end
  from profiles p
  left join learner_friends a on a.user_id = auth.uid() and a.friend_id = p.user_id
  left join learner_friends b on b.user_id = p.user_id and b.friend_id = auth.uid()
  where auth.uid() is not null and p.user_id <> auth.uid() and (p.show_publicly or b.user_id is not null)
    and not exists (select 1 from user_roles r where r.user_id = p.user_id)
    and not exists (select 1 from twin_blocks k where (k.blocker = auth.uid() and k.blocked = p.user_id) or (k.blocker = p.user_id and k.blocked = auth.uid()))
  order by (b.user_id is not null and a.user_id is null) desc, p.updated_at desc limit 200
$$;
revoke execute on function public.people_list() from public, anon;
grant execute on function public.people_list() to authenticated;

-- Official blog articles: members submit, an admin approves.
create table if not exists public.blog_submissions (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  author text not null check (char_length(author) between 1 and 60),
  title text not null check (char_length(title) between 4 and 120),
  body text not null check (char_length(body) between 100 and 20000),
  status text not null default 'pending' check (status in ('pending','published','returned')),
  note text, created_at timestamptz not null default now());
alter table public.blog_submissions enable row level security;
revoke all on public.blog_submissions from anon, authenticated;
grant select on public.blog_submissions to authenticated;
grant insert (author, title, body) on public.blog_submissions to authenticated;
drop policy if exists "read own or admin" on public.blog_submissions;
create policy "read own or admin" on public.blog_submissions for select to authenticated using (user_id = auth.uid() or private.is_admin(auth.uid()));
drop policy if exists "submit own" on public.blog_submissions;
create policy "submit own" on public.blog_submissions for insert to authenticated with check (user_id = auth.uid());

create or replace function public.review_blog(p_id uuid, p_publish boolean, p_note text default null) returns void
language plpgsql security definer set search_path = public as $$
declare s blog_submissions; safe text;
begin
  if not private.is_admin(auth.uid()) then raise exception 'not allowed'; end if;
  update blog_submissions set status = case when p_publish then 'published' else 'returned' end, note = p_note
  where id = p_id and status = 'pending' returning * into s;
  if not found or not p_publish then return; end if;
  safe := replace(replace(replace(s.body, '&', '&amp;'), '<', '&lt;'), '>', '&gt;');
  insert into blog_posts (title, content, excerpt, category, is_published, published_at)
  values (s.title, '<p><em>By ' || replace(replace(s.author, '&', '&amp;'), '<', '&lt;') || '</em></p><p>' || regexp_replace(safe, E'(\r?\n){2,}', '</p><p>', 'g') || '</p>',
          left(s.body, 160), 'Community', true, now());
end $$;
revoke execute on function public.review_blog(uuid, boolean, text) from public, anon;
grant execute on function public.review_blog(uuid, boolean, text) to authenticated;
