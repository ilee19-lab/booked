-- Booked. v1.4 | Migration 7 of 9: application functions (SDD §5.3, §9.2-§9.4, §12.1)
-- Hardening (SDD §9.4): SET search_path = '', fully qualified names, identity only from auth.uid(),
-- no client-callable function takes a user ID, explicit RETURNS TABLE columns, bounded inputs, no dynamic SQL.
-- EXECUTE grants are applied in migration 8.

------------------------------------------------------------------------------------------------
-- get_profile_card (DEFINER): card for one exact username (D1). No row across a block in either
-- direction (D12): the same result as an unknown username.
-- IMPLEMENTATION CHOICE: user_id is returned because the card's follow button needs it.
------------------------------------------------------------------------------------------------
create function public.get_profile_card(p_username extensions.citext)
returns table (
  user_id              uuid,
  username             extensions.citext,
  display_name         text,
  avatar_path          text,
  is_private           boolean,
  follower_count       bigint,
  following_count      bigint,
  viewer_follow_status public.follow_status,
  is_self              boolean
)
language plpgsql
stable
security definer
set search_path = ''
as $$
declare
  v_uid uuid := auth.uid();
begin
  if v_uid is null then
    raise exception 'Not authenticated' using errcode = '28000';
  end if;

  return query
  select p.id,
         p.username,
         p.display_name,
         p.avatar_path,
         p.visibility = 'private',
         (select count(*) from public.follows f where f.followee_id = p.id and f.status = 'accepted'),
         (select count(*) from public.follows f where f.follower_id = p.id and f.status = 'accepted'),
         (select f.status from public.follows f where f.follower_id = v_uid and f.followee_id = p.id),
         p.id = v_uid
  from public.profiles p
  where p.username = p_username
    and not exists (
      select 1 from public.blocks b
      where (b.blocker_id = v_uid and b.blocked_id = p.id)
         or (b.blocker_id = p.id  and b.blocked_id = v_uid)
    );
end;
$$;

------------------------------------------------------------------------------------------------
-- get_feed (INVOKER): D7. Every post the caller may see, newest first, keyset pagination,
-- rating-only reviews left out (D2). RLS on posts and profiles still applies.
-- No cover field until D10 passes (the cover column does not exist yet).
------------------------------------------------------------------------------------------------
create function public.get_feed(
  p_before_created_at timestamptz default null,
  p_before_id         uuid        default null,
  p_limit             integer     default 20
)
returns table (
  post_id             uuid,
  post_type           public.post_type,
  rating              smallint,
  body                text,
  update_type         public.reading_update_type,
  progress_percent    smallint,
  created_at          timestamptz,
  updated_at          timestamptz,
  like_count          integer,
  comment_count       integer,
  liked_by_me         boolean,
  author_username     extensions.citext,
  author_display_name text,
  author_avatar_path  text,
  book_id             uuid,
  book_title          text,
  book_authors        text[]
)
language sql
stable
set search_path = ''
as $$
  select p.id, p.post_type, p.rating, p.body, p.update_type, p.progress_percent,
         p.created_at, p.updated_at, p.like_count, p.comment_count,
         exists (select 1 from public.post_likes l where l.post_id = p.id and l.user_id = auth.uid()),
         a.username, a.display_name, a.avatar_path,
         b.id, b.title, b.authors
  from public.posts p
  join public.profiles a on a.id = p.author_id
  join public.books    b on b.id = p.book_id
  where not (p.post_type = 'review' and p.body is null)
    -- Visibility written into the query so indexes can be used; RLS remains the authority.
    and (p.author_id = auth.uid()
         or a.visibility = 'public'
         or exists (select 1 from public.follows f
                    where f.follower_id = auth.uid() and f.followee_id = p.author_id and f.status = 'accepted'))
    and (p_before_created_at is null or p_before_id is null
         or (p.created_at, p.id) < (p_before_created_at, p_before_id))
  order by p.created_at desc, p.id desc
  limit least(greatest(coalesce(p_limit, 20), 1), 50);
$$;

------------------------------------------------------------------------------------------------
-- rebuild_recommendations (DEFINER, private, no client grant): shared worker.
-- Score = sum of effective preference weights (quiz_weight + 1 if manual) over shared tags.
-- Leaves out books already on the user's shelf or reviewed by them. Keeps the top 10 (D9 default).
-- IMPLEMENTATION CHOICE: ties broken by book id so results are deterministic.
------------------------------------------------------------------------------------------------
create function private.rebuild_recommendations(p_uid uuid)
returns void
language plpgsql
security definer
set search_path = ''
as $$
begin
  delete from public.recommendations r where r.user_id = p_uid;

  insert into public.recommendations (user_id, book_id, score, matched_tag_ids)
  select p_uid,
         bt.book_id,
         least(sum(up.quiz_weight + case when up.is_manual then 1 else 0 end), 32767)::smallint,
         array_agg(bt.tag_id order by bt.tag_id)
  from public.user_preferences up
  join public.book_tags bt on bt.tag_id = up.tag_id
  where up.user_id = p_uid
    and not exists (select 1 from public.shelf_entries s
                    where s.user_id = p_uid and s.book_id = bt.book_id)
    and not exists (select 1 from public.posts p
                    where p.author_id = p_uid and p.book_id = bt.book_id and p.post_type = 'review')
  group by bt.book_id
  order by 3 desc, bt.book_id
  limit 10;
end;
$$;

------------------------------------------------------------------------------------------------
-- refresh_recommendations (DEFINER): no parameters; rebuilds the caller's own recommendations.
------------------------------------------------------------------------------------------------
create function public.refresh_recommendations()
returns void
language plpgsql
security definer
set search_path = ''
as $$
begin
  if auth.uid() is null then
    raise exception 'Not authenticated' using errcode = '28000';
  end if;
  perform private.rebuild_recommendations(auth.uid());
end;
$$;

------------------------------------------------------------------------------------------------
-- submit_quiz (DEFINER): the only writer of quiz_answers and user_preferences.quiz_weight (§9.2, §9.3).
-- Validates everything before writing anything; one transaction.
------------------------------------------------------------------------------------------------
create function public.submit_quiz(p_option_ids integer[])
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_uid uuid := auth.uid();
  v_bad_question integer;
begin
  -- 1. Signed in
  if v_uid is null then
    raise exception 'Not authenticated' using errcode = '28000';
  end if;

  -- Serialize submissions by the same user (§9.2, step 1)
  perform pg_catalog.pg_advisory_xact_lock(pg_catalog.hashtextextended(v_uid::text, 0));

  -- 2. Array present, 100 entries or fewer, no duplicates
  if p_option_ids is null then
    raise exception 'Quiz answers are required' using errcode = '22023';
  end if;
  if pg_catalog.cardinality(p_option_ids) > 100 then
    raise exception 'Too many answers' using errcode = '22023';
  end if;
  if pg_catalog.cardinality(p_option_ids) <> (select count(distinct x) from unnest(p_option_ids) as x) then
    raise exception 'Duplicate answers are not allowed' using errcode = '22023';
  end if;

  -- 3. Every option exists and belongs to an active question
  if exists (
    select 1
    from unnest(p_option_ids) as x(option_id)
    left join public.quiz_options   o on o.id = x.option_id
    left join public.quiz_questions q on q.id = o.question_id
    where o.id is null or q.is_active is not true
  ) then
    raise exception 'One or more answers are not valid' using errcode = '22023';
  end if;

  -- 4. For every active question, the number of chosen options is within [min_selections, max_selections]
  select q.id into v_bad_question
  from public.quiz_questions q
  left join (
    select o.question_id, count(*) as n
    from unnest(p_option_ids) as x(option_id)
    join public.quiz_options o on o.id = x.option_id
    group by o.question_id
  ) c on c.question_id = q.id
  where q.is_active
    and (coalesce(c.n, 0) < q.min_selections
         or (q.max_selections is not null and coalesce(c.n, 0) > q.max_selections))
  order by q.group_no, q.position, q.id
  limit 1;

  if v_bad_question is not null then
    raise exception 'Question % has an invalid number of answers', v_bad_question using errcode = '22023';
  end if;

  -- Replace answers
  delete from public.quiz_answers a where a.user_id = v_uid;
  insert into public.quiz_answers (user_id, option_id, question_id)
  select v_uid, o.id, o.question_id
  from unnest(p_option_ids) as x(option_id)
  join public.quiz_options o on o.id = x.option_id;

  -- Rebuild preferences (§9.2, corrected order; manual rows are never deleted)
  -- Step 2: remove old quiz-only rows
  delete from public.user_preferences up where up.user_id = v_uid and not up.is_manual;
  -- Step 3: reset quiz weights on manual rows (CHECK holds because is_manual is true)
  update public.user_preferences up set quiz_weight = 0 where up.user_id = v_uid and up.is_manual;
  -- Step 4: apply new results; on an existing (manual) row only quiz_weight changes
  insert into public.user_preferences (user_id, tag_id, quiz_weight, is_manual)
  select v_uid, ot.tag_id, least(count(*), 32767)::smallint, false
  from unnest(p_option_ids) as x(option_id)
  join public.quiz_option_tags ot on ot.option_id = x.option_id
  group by ot.tag_id
  on conflict (user_id, tag_id) do update set quiz_weight = excluded.quiz_weight;

  -- Refresh recommendations and mark onboarding complete (first completion is kept)
  perform private.rebuild_recommendations(v_uid);
  update public.profiles p
     set onboarding_completed_at = coalesce(p.onboarding_completed_at, now())
   where p.id = v_uid;
end;
$$;

------------------------------------------------------------------------------------------------
-- suggest_readers (DEFINER): FR-034-036. Overlap of preference tags.
-- Leaves out the caller and blocks in either direction (D12).
-- PROPOSED BEHAVIOR (D6 unresolved): private profiles are not suggested to other users.
-- IMPLEMENTATION CHOICE: ranked by number of shared tags, then username.
------------------------------------------------------------------------------------------------
create function public.suggest_readers(p_limit integer default 10)
returns table (
  username     extensions.citext,
  display_name text,
  avatar_path  text,
  shared_tags  text[],
  shared_count integer
)
language plpgsql
stable
security definer
set search_path = ''
as $$
declare
  v_uid uuid := auth.uid();
begin
  if v_uid is null then
    raise exception 'Not authenticated' using errcode = '28000';
  end if;

  return query
  select pr.username, pr.display_name, pr.avatar_path,
         array_agg(t.name order by t.name),
         count(*)::integer
  from public.user_preferences mine
  join public.user_preferences other on other.tag_id = mine.tag_id and other.user_id <> v_uid
  join public.profiles pr on pr.id = other.user_id
  join public.tags t on t.id = mine.tag_id
  where mine.user_id = v_uid
    and pr.visibility = 'public'   -- D6 (proposed)
    and not exists (
      select 1 from public.blocks b
      where (b.blocker_id = v_uid    and b.blocked_id = pr.id)
         or (b.blocker_id = pr.id    and b.blocked_id = v_uid)
    )
  group by pr.id, pr.username, pr.display_name, pr.avatar_path
  order by count(*) desc, pr.username
  limit least(greatest(coalesce(p_limit, 10), 1), 50);
end;
$$;

------------------------------------------------------------------------------------------------
-- book_rating_stats (DEFINER): anonymous aggregates over all ratings, including private users' (D4).
-- Both count and average are null below 3 ratings (D4a).
------------------------------------------------------------------------------------------------
create function public.book_rating_stats(p_book_ids uuid[])
returns table (
  book_id        uuid,
  rating_count   integer,
  rating_average numeric
)
language plpgsql
stable
security definer
set search_path = ''
as $$
begin
  if auth.uid() is null then
    raise exception 'Not authenticated' using errcode = '28000';
  end if;
  if p_book_ids is null or pg_catalog.cardinality(p_book_ids) > 100 then
    raise exception 'Between 1 and 100 book ids are required' using errcode = '22023';
  end if;

  return query
  select x.book_id,
         case when count(p.id) >= 3 then count(p.id)::integer end,
         case when count(p.id) >= 3 then round(avg(p.rating), 2) end
  from (select distinct u as book_id from unnest(p_book_ids) as u) x
  left join public.posts p on p.book_id = x.book_id and p.post_type = 'review'
  group by x.book_id;
end;
$$;

------------------------------------------------------------------------------------------------
-- get_blocked_users (DEFINER): D12b. The caller's own blocks only; five fields, nothing else.
------------------------------------------------------------------------------------------------
create function public.get_blocked_users()
returns table (
  blocked_user_id uuid,
  username        extensions.citext,
  display_name    text,
  avatar_path     text,
  blocked_at      timestamptz
)
language plpgsql
stable
security definer
set search_path = ''
as $$
begin
  if auth.uid() is null then
    raise exception 'Not authenticated' using errcode = '28000';
  end if;

  return query
  select b.blocked_id, p.username, p.display_name, p.avatar_path, b.created_at
  from public.blocks b
  join public.profiles p on p.id = b.blocked_id
  where b.blocker_id = auth.uid()
  order by b.created_at desc;
end;
$$;

------------------------------------------------------------------------------------------------
-- get_comments (DEFINER): R2. Card-limited author fields only; no author id, bio or visibility.
-- Nothing if the caller cannot view the post's author; comments across a block are left out.
------------------------------------------------------------------------------------------------
create function public.get_comments(
  p_post_id          uuid,
  p_after_created_at timestamptz default null,
  p_after_id         uuid        default null,
  p_limit            integer     default 50
)
returns table (
  comment_id          uuid,
  body                text,
  created_at          timestamptz,
  updated_at          timestamptz,
  author_username     extensions.citext,
  author_display_name text,
  author_avatar_path  text,
  is_own              boolean,
  can_delete          boolean
)
language plpgsql
stable
security definer
set search_path = ''
as $$
declare
  v_uid         uuid := auth.uid();
  v_post_author uuid;
begin
  if v_uid is null then
    raise exception 'Not authenticated' using errcode = '28000';
  end if;

  select p.author_id into v_post_author from public.posts p where p.id = p_post_id;
  if v_post_author is null or not private.can_view_profile(v_post_author) then
    return;
  end if;

  return query
  select c.id, c.body, c.created_at, c.updated_at,
         pr.username, pr.display_name, pr.avatar_path,
         c.author_id = v_uid,
         (c.author_id = v_uid or v_post_author = v_uid)
  from public.comments c
  join public.profiles pr on pr.id = c.author_id
  where c.post_id = p_post_id
    and not private.has_block_with(c.author_id)
    and (p_after_created_at is null or p_after_id is null
         or (c.created_at, c.id) > (p_after_created_at, p_after_id))
  order by c.created_at, c.id
  limit least(greatest(coalesce(p_limit, 50), 1), 50);
end;
$$;

------------------------------------------------------------------------------------------------
-- get_follow_list (DEFINER): R2, R2b (approved).
-- The list owner's visibility controls access. Entries: username, display_name, avatar_path only.
-- Blocked users are left out in both directions. A private user is listed only to themselves or
-- their accepted followers; they are still counted on the card. 'requests' is for the owner only.
-- IMPLEMENTATION CHOICE: ordered by username; the cursor is the last username returned.
------------------------------------------------------------------------------------------------
create function public.get_follow_list(
  p_username       extensions.citext,
  p_list_kind      text,
  p_after_username extensions.citext default null,
  p_limit          integer           default 50
)
returns table (
  username     extensions.citext,
  display_name text,
  avatar_path  text
)
language plpgsql
stable
security definer
set search_path = ''
as $$
declare
  v_uid   uuid := auth.uid();
  v_owner uuid;
begin
  if v_uid is null then
    raise exception 'Not authenticated' using errcode = '28000';
  end if;
  if p_list_kind is null or p_list_kind not in ('followers', 'following', 'requests') then
    raise exception 'list_kind must be followers, following or requests' using errcode = '22023';
  end if;

  select p.id into v_owner from public.profiles p where p.username = p_username;
  if v_owner is null then
    return;
  end if;

  if p_list_kind = 'requests' then
    if v_owner <> v_uid then
      return;
    end if;
    return query
    select pr.username, pr.display_name, pr.avatar_path
    from public.follows f
    join public.profiles pr on pr.id = f.follower_id
    where f.followee_id = v_uid
      and f.status = 'pending'
      and not private.has_block_with(pr.id)
      and (p_after_username is null or pr.username > p_after_username)
    order by pr.username
    limit least(greatest(coalesce(p_limit, 50), 1), 50);
    return;
  end if;

  if not private.can_view_profile(v_owner) then
    return;
  end if;

  return query
  select pr.username, pr.display_name, pr.avatar_path
  from public.follows f
  join public.profiles pr
    on pr.id = case when p_list_kind = 'followers' then f.follower_id else f.followee_id end
  where f.status = 'accepted'
    and (case when p_list_kind = 'followers' then f.followee_id else f.follower_id end) = v_owner
    and not private.has_block_with(pr.id)
    and (pr.visibility = 'public'
         or pr.id = v_uid
         or exists (select 1 from public.follows mine
                    where mine.follower_id = v_uid and mine.followee_id = pr.id and mine.status = 'accepted'))
    and (p_after_username is null or pr.username > p_after_username)
  order by pr.username
  limit least(greatest(coalesce(p_limit, 50), 1), 50);
end;
$$;
