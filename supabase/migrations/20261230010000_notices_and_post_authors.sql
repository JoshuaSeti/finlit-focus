-- Messages waiting for Fin to deliver.
create table if not exists public.user_notices (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  body text not null, created_at timestamptz not null default now(), sent_at timestamptz);
alter table public.user_notices enable row level security;
revoke all on public.user_notices from anon, authenticated;

create or replace function public.queue_notice() returns trigger
language plpgsql security definer set search_path = public as $$
declare who text; owner uuid; wall text;
begin
  begin
    if tg_table_name = 'learner_friends' then
      -- Twin requests already have their own message.
      if exists (select 1 from twin_connects c join twin_profiles t on t.link_id = c.to_link
                 where (c.from_user = new.user_id and t.user_id = new.friend_id) or (c.from_user = new.friend_id and t.user_id = new.user_id)) then return null; end if;
      select coalesce(nullif(trim(display_name), ''), split_part(full_name, ' ', 1), 'Someone') into who from profiles where user_id = new.user_id;
      insert into user_notices (user_id, body) values (new.friend_id,
        case when exists (select 1 from learner_friends where user_id = new.friend_id and friend_id = new.user_id)
          then who || ' accepted your connection. 🎉' else who || ' wants to connect with you. 👋 Reply on FinLit: https://finlit-zm.org/community' end);
    elsif tg_table_name = 'community_posts' then
      if new.parent_id is null then return null; end if;
      select p.user_id, p.wall into owner, wall from community_posts p where p.id = new.parent_id;
      if owner <> new.user_id and not exists (select 1 from user_notices where user_id = owner and sent_at is null and body like '%replied to your post%') then
        insert into user_notices (user_id, body) values (owner, '💬 Someone replied to your post: https://finlit-zm.org/community');
      end if;
    else
      if new.status <> old.status then
        insert into user_notices (user_id, body) values (new.user_id, case when new.status = 'published'
          then '🎉 Your article is live on the FinLit blog: https://finlit-zm.org/resources-blog'
          else '✍🏽 Your article was sent back with a note: https://finlit-zm.org/write' end);
      end if;
    end if;
  exception when others then raise warning 'notice: %', sqlerrm; -- never block the action itself
  end;
  return null;
end $$;
drop trigger if exists notice_friend on public.learner_friends;
create trigger notice_friend after insert on public.learner_friends for each row execute function public.queue_notice();
drop trigger if exists notice_reply on public.community_posts;
create trigger notice_reply after insert on public.community_posts for each row execute function public.queue_notice();
drop trigger if exists notice_blog on public.blog_submissions;
create trigger notice_blog after update of status on public.blog_submissions for each row execute function public.queue_notice();

drop function if exists public.community_feed(text);
create function public.community_feed(p_wall text)
returns table (id uuid, parent_id uuid, author uuid, name text, town text, profile_id uuid, body text, live boolean, created_at timestamptz, helped bigint, mine boolean, moderator boolean)
language sql stable security definer set search_path = public as $$
  select c.id, c.parent_id, c.user_id, coalesce(nullif(trim(p.display_name), ''), nullif(split_part(trim(p.full_name), ' ', 1), ''), 'Member'),
    p.town, p.id, c.body, c.live, c.created_at,
    (select count(*) from community_marks m where m.post_id = c.id and m.kind = 'helped'),
    c.user_id = auth.uid(), private.is_admin(auth.uid())
  from community_posts c left join profiles p on p.user_id = c.user_id
  where auth.uid() is not null and c.wall = p_wall
    and (c.live or c.user_id = auth.uid() or private.is_admin(auth.uid()))
    and not exists (select 1 from twin_blocks b where (b.blocker = auth.uid() and b.blocked = c.user_id) or (b.blocker = c.user_id and b.blocked = auth.uid()))
  order by c.created_at desc limit 200
$$;
revoke execute on function public.community_feed(text) from public, anon;
grant execute on function public.community_feed(text) to authenticated;
