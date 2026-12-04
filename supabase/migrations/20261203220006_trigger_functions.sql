-- Booked. v1.4 | Migration 6 of 9: trigger functions and triggers (SDD §5.3, §9.4, §12.2)
-- All trigger functions live in "private" with no client EXECUTE grant.
-- NOT INCLUDED: private.accept_pending_on_public() (D19 is unresolved). Without it, pending requests stay pending
-- when a profile becomes public. Adding it later is a separate, additive migration.

------------------------------------------------------------------------------------------------
-- handle_new_user (DEFINER): creates the profile at sign-up from three metadata keys only (D15).
-- IMPLEMENTATION CHOICE: metadata keys are username, display_name, age_confirmed. Any other key is ignored.
------------------------------------------------------------------------------------------------
create function private.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  m jsonb := coalesce(new.raw_user_meta_data, '{}'::jsonb);
begin
  if coalesce(m ->> 'age_confirmed', '') <> 'true' then
    raise exception 'Sign-up requires confirming you are 13 or older' using errcode = '23514';
  end if;

  insert into public.profiles (id, username, display_name, age_confirmed_at)
  values (new.id, m ->> 'username', m ->> 'display_name', now());

  return new;
end;
$$;

create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function private.handle_new_user();

------------------------------------------------------------------------------------------------
-- set_updated_at (INVOKER): the only writer of updated_at (R5).
------------------------------------------------------------------------------------------------
create function private.set_updated_at()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  new.updated_at := now();
  return new;
end;
$$;

create trigger profiles_set_updated_at         before update on public.profiles         for each row execute function private.set_updated_at();
create trigger books_set_updated_at            before update on public.books            for each row execute function private.set_updated_at();
create trigger user_preferences_set_updated_at before update on public.user_preferences for each row execute function private.set_updated_at();
create trigger shelf_entries_set_updated_at    before update on public.shelf_entries    for each row execute function private.set_updated_at();
create trigger comments_set_updated_at         before update of body on public.comments for each row execute function private.set_updated_at();
-- IMPLEMENTATION CHOICE: only real edits mark a post as updated; counter changes from likes and comments do not.
create trigger posts_set_updated_at
  before update of rating, body, progress_percent on public.posts
  for each row execute function private.set_updated_at();

------------------------------------------------------------------------------------------------
-- set_books_search_vector (INVOKER): R3. A generated column is impossible because array_to_string()
-- is STABLE (verified on PostgreSQL 16.15). Books are written only by the service role.
------------------------------------------------------------------------------------------------
create function private.set_books_search_vector()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  new.search_vector :=
       setweight(pg_catalog.to_tsvector('pg_catalog.english'::pg_catalog.regconfig, coalesce(new.title, '')), 'A')
    || setweight(pg_catalog.to_tsvector('pg_catalog.simple'::pg_catalog.regconfig,
                                        pg_catalog.array_to_string(new.authors, ' ')), 'B');
  return new;
end;
$$;

create trigger books_set_search_vector
  before insert or update of title, authors on public.books
  for each row execute function private.set_books_search_vector();

------------------------------------------------------------------------------------------------
-- set_follow_status (DEFINER): the follower can never choose the status (SDD §6, T13).
-- On insert: rejects follows across a block; accepted for public profiles, pending for private ones.
-- On update: stamps responded_at when a pending request is accepted (the UPDATE policy allows only that change).
------------------------------------------------------------------------------------------------
create function private.set_follow_status()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_visibility public.profile_visibility;
begin
  if tg_op = 'INSERT' then
    if exists (
      select 1 from public.blocks b
      where (b.blocker_id = new.follower_id and b.blocked_id = new.followee_id)
         or (b.blocker_id = new.followee_id and b.blocked_id = new.follower_id)
    ) then
      raise exception 'Cannot follow this account' using errcode = '42501';
    end if;

    select p.visibility into v_visibility from public.profiles p where p.id = new.followee_id;

    new.created_at := now();
    if v_visibility = 'public' then
      new.status := 'accepted';
      new.responded_at := now();
    else
      new.status := 'pending';
      new.responded_at := null;
    end if;
  elsif tg_op = 'UPDATE' then
    if old.status = 'pending' and new.status = 'accepted' then
      new.responded_at := now();
    end if;
  end if;
  return new;
end;
$$;

create trigger follows_set_status
  before insert or update on public.follows
  for each row execute function private.set_follow_status();

------------------------------------------------------------------------------------------------
-- bump_post_counters (DEFINER): clients cannot write like_count or comment_count.
------------------------------------------------------------------------------------------------
create function private.bump_post_counters()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  if tg_table_name = 'post_likes' then
    if tg_op = 'INSERT' then
      update public.posts set like_count = like_count + 1 where id = new.post_id;
    else
      update public.posts set like_count = greatest(like_count - 1, 0) where id = old.post_id;
    end if;
  else  -- comments
    if tg_op = 'INSERT' then
      update public.posts set comment_count = comment_count + 1 where id = new.post_id;
    else
      update public.posts set comment_count = greatest(comment_count - 1, 0) where id = old.post_id;
    end if;
  end if;
  return null;
end;
$$;

create trigger post_likes_bump_counters after insert or delete on public.post_likes for each row execute function private.bump_post_counters();
create trigger comments_bump_counters   after insert or delete on public.comments   for each row execute function private.bump_post_counters();

------------------------------------------------------------------------------------------------
-- sync_shelf_from_update (INVOKER): D3 as changed, D3a.
-- started or progress -> currently_reading (also from read: a re-read); finished -> read. Posts are never modified.
-- user_id is left to its default (auth.uid()), which the posts INSERT policy guarantees equals author_id.
------------------------------------------------------------------------------------------------
create function private.sync_shelf_from_update()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  insert into public.shelf_entries (book_id, status)
  values (
    new.book_id,
    case when new.update_type = 'finished' then 'read'::public.shelf_status
         else 'currently_reading'::public.shelf_status end
  )
  on conflict (user_id, book_id) do update set status = excluded.status;
  return null;
end;
$$;

create trigger posts_sync_shelf
  after insert on public.posts
  for each row
  when (new.post_type = 'reading_update')
  execute function private.sync_shelf_from_update();

------------------------------------------------------------------------------------------------
-- remove_follows_on_block (INVOKER): D12. The blocker is a party to both rows, so the DELETE policy allows it.
------------------------------------------------------------------------------------------------
create function private.remove_follows_on_block()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  delete from public.follows f
  where (f.follower_id = new.blocker_id and f.followee_id = new.blocked_id)
     or (f.follower_id = new.blocked_id and f.followee_id = new.blocker_id);
  return null;
end;
$$;

create trigger blocks_remove_follows
  after insert on public.blocks
  for each row execute function private.remove_follows_on_block();

------------------------------------------------------------------------------------------------
-- No client role may execute trigger functions.
------------------------------------------------------------------------------------------------
revoke execute on function private.handle_new_user()         from public, anon, authenticated;
revoke execute on function private.set_updated_at()          from public, anon, authenticated;
revoke execute on function private.set_books_search_vector() from public, anon, authenticated;
revoke execute on function private.set_follow_status()       from public, anon, authenticated;
revoke execute on function private.bump_post_counters()      from public, anon, authenticated;
revoke execute on function private.sync_shelf_from_update()  from public, anon, authenticated;
revoke execute on function private.remove_follows_on_block() from public, anon, authenticated;
