-- Booked. v1.4 | Migration 8 of 9: RLS policies, table and column grants, function EXECUTE grants
-- (SDD §6.2-§6.3, §9.2-§9.4, §12.1, §12.4; Sign-Off Package §3)
-- anon gets nothing. service_role keeps Supabase's defaults and bypasses RLS (catalog import only).
-- auth.uid() is wrapped in (select ...) so it is evaluated once per statement.

------------------------------------------------------------------------------------------------
-- Enable RLS on every table
------------------------------------------------------------------------------------------------
alter table public.profiles         enable row level security;
alter table public.books            enable row level security;
alter table public.tags             enable row level security;
alter table public.book_tags        enable row level security;
alter table public.quiz_questions   enable row level security;
alter table public.quiz_options     enable row level security;
alter table public.quiz_option_tags enable row level security;
alter table public.quiz_answers     enable row level security;
alter table public.user_preferences enable row level security;
alter table public.shelf_entries    enable row level security;
alter table public.posts            enable row level security;
alter table public.post_likes       enable row level security;
alter table public.comments         enable row level security;
alter table public.follows          enable row level security;
alter table public.blocks           enable row level security;
alter table public.recommendations  enable row level security;

------------------------------------------------------------------------------------------------
-- Start from no client privileges, then grant exactly what the SDD allows
------------------------------------------------------------------------------------------------
revoke all on all tables in schema public from anon, authenticated;

-- profiles: read (rows filtered by RLS); update only 5 columns (R5). No client insert or delete.
grant select on public.profiles to authenticated;
grant update (username, display_name, bio, avatar_path, visibility) on public.profiles to authenticated;

-- Reference data: read-only for clients; written by the service role
grant select on public.books, public.tags, public.book_tags,
                public.quiz_questions, public.quiz_options, public.quiz_option_tags to authenticated;

-- Owner-only reads; writes only through submit_quiz() / rebuild_recommendations()
grant select on public.quiz_answers, public.recommendations to authenticated;

-- user_preferences: clients write only tag_id and is_manual (quiz_weight is server-only, §9.2)
grant select, delete on public.user_preferences to authenticated;
grant insert (tag_id, is_manual) on public.user_preferences to authenticated;
grant update (is_manual)         on public.user_preferences to authenticated;

-- shelf_entries
grant select, delete on public.shelf_entries to authenticated;
grant insert (book_id, status) on public.shelf_entries to authenticated;
grant update (status)          on public.shelf_entries to authenticated;

-- posts: post_type, book_id, author_id and counters are not updatable
grant select, delete on public.posts to authenticated;
grant insert (book_id, post_type, rating, body, update_type, progress_percent) on public.posts to authenticated;
grant update (rating, body, progress_percent)                                  on public.posts to authenticated;

-- post_likes
grant select, delete on public.post_likes to authenticated;
grant insert (post_id) on public.post_likes to authenticated;

-- comments
grant select, delete on public.comments to authenticated;
grant insert (post_id, body) on public.comments to authenticated;
grant update (body)          on public.comments to authenticated;

-- follows: status is forced by trigger on insert; only status can be updated (by the followee, via policy)
grant select, delete on public.follows to authenticated;
grant insert (followee_id) on public.follows to authenticated;
grant update (status)      on public.follows to authenticated;

-- blocks
grant select, delete on public.blocks to authenticated;
grant insert (blocked_id) on public.blocks to authenticated;

------------------------------------------------------------------------------------------------
-- Policies
------------------------------------------------------------------------------------------------

-- profiles: full row only when viewable (D1, D12); the card goes through get_profile_card()
create policy profiles_select on public.profiles for select to authenticated
  using (private.can_view_profile(id));
create policy profiles_update_own on public.profiles for update to authenticated
  using (id = (select auth.uid())) with check (id = (select auth.uid()));

-- Reference data
create policy books_select            on public.books            for select to authenticated using (true);
create policy tags_select             on public.tags             for select to authenticated using (true);
create policy book_tags_select        on public.book_tags        for select to authenticated using (true);
create policy quiz_questions_select   on public.quiz_questions   for select to authenticated using (true);
create policy quiz_options_select     on public.quiz_options     for select to authenticated using (true);
create policy quiz_option_tags_select on public.quiz_option_tags for select to authenticated using (true);

-- quiz_answers, recommendations: owner reads only
create policy quiz_answers_select_own on public.quiz_answers for select to authenticated
  using (user_id = (select auth.uid()));
create policy recommendations_select_own on public.recommendations for select to authenticated
  using (user_id = (select auth.uid()));

-- user_preferences
create policy user_preferences_select on public.user_preferences for select to authenticated
  using (private.can_view_profile(user_id));
create policy user_preferences_insert_own on public.user_preferences for insert to authenticated
  with check (user_id = (select auth.uid()));
create policy user_preferences_update_own on public.user_preferences for update to authenticated
  using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));
create policy user_preferences_delete_own on public.user_preferences for delete to authenticated
  using (user_id = (select auth.uid()));

-- shelf_entries (any of the three enum values, R6)
create policy shelf_entries_select on public.shelf_entries for select to authenticated
  using (private.can_view_profile(user_id));
create policy shelf_entries_insert_own on public.shelf_entries for insert to authenticated
  with check (user_id = (select auth.uid()));
create policy shelf_entries_update_own on public.shelf_entries for update to authenticated
  using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));
create policy shelf_entries_delete_own on public.shelf_entries for delete to authenticated
  using (user_id = (select auth.uid()));

-- posts (D1, D4)
create policy posts_select on public.posts for select to authenticated
  using (private.can_view_profile(author_id));
create policy posts_insert_own on public.posts for insert to authenticated
  with check (author_id = (select auth.uid()));
create policy posts_update_own on public.posts for update to authenticated
  using (author_id = (select auth.uid())) with check (author_id = (select auth.uid()));
create policy posts_delete_own on public.posts for delete to authenticated
  using (author_id = (select auth.uid()));

-- post_likes: own rows only, so likers can never be listed (D5, D12c); like only visible posts
create policy post_likes_select_own on public.post_likes for select to authenticated
  using (user_id = (select auth.uid()));
create policy post_likes_insert_own on public.post_likes for insert to authenticated
  with check (user_id = (select auth.uid())
              and exists (select 1 from public.posts p where p.id = post_id));  -- posts RLS applies
create policy post_likes_delete_own on public.post_likes for delete to authenticated
  using (user_id = (select auth.uid()));

-- comments (D5, D12): parent post visible and no block with the comment's author
create policy comments_select on public.comments for select to authenticated
  using (exists (select 1 from public.posts p where p.id = post_id)   -- posts RLS applies
         and not private.has_block_with(author_id));
-- A visible post implies no block with its author (can_view_profile is false across a block)
create policy comments_insert_own on public.comments for insert to authenticated
  with check (author_id = (select auth.uid())
              and exists (select 1 from public.posts p where p.id = post_id));
create policy comments_update_own on public.comments for update to authenticated
  using (author_id = (select auth.uid())) with check (author_id = (select auth.uid()));
create policy comments_delete on public.comments for delete to authenticated
  using (author_id = (select auth.uid())
         or exists (select 1 from public.posts p where p.id = post_id and p.author_id = (select auth.uid())));

-- follows: rows involving the caller only (R2); third-party lists go through get_follow_list()
create policy follows_select_own on public.follows for select to authenticated
  using (follower_id = (select auth.uid()) or followee_id = (select auth.uid()));
create policy follows_insert_own on public.follows for insert to authenticated
  with check (follower_id = (select auth.uid()));
-- Only the followee, and only from pending to accepted
create policy follows_accept on public.follows for update to authenticated
  using (followee_id = (select auth.uid()) and status = 'pending')
  with check (followee_id = (select auth.uid()) and status = 'accepted');
create policy follows_delete on public.follows for delete to authenticated
  using (follower_id = (select auth.uid()) or followee_id = (select auth.uid()));

-- blocks: blocker only (D12)
create policy blocks_select_own on public.blocks for select to authenticated
  using (blocker_id = (select auth.uid()));
create policy blocks_insert_own on public.blocks for insert to authenticated
  with check (blocker_id = (select auth.uid()));
create policy blocks_delete_own on public.blocks for delete to authenticated
  using (blocker_id = (select auth.uid()));

------------------------------------------------------------------------------------------------
-- Function EXECUTE grants: client-callable functions only (SDD §9.4 inventory)
------------------------------------------------------------------------------------------------
revoke execute on all functions in schema public  from public, anon, authenticated;

grant execute on function public.get_profile_card(extensions.citext)                                to authenticated;
grant execute on function public.get_feed(timestamptz, uuid, integer)                               to authenticated;
grant execute on function public.submit_quiz(integer[])                                             to authenticated;
grant execute on function public.refresh_recommendations()                                          to authenticated;
grant execute on function public.suggest_readers(integer)                                           to authenticated;
grant execute on function public.book_rating_stats(uuid[])                                          to authenticated;
grant execute on function public.get_blocked_users()                                                to authenticated;
grant execute on function public.get_comments(uuid, timestamptz, uuid, integer)                     to authenticated;
grant execute on function public.get_follow_list(extensions.citext, text, extensions.citext, integer) to authenticated;

-- Private worker: callable only from the DEFINER functions above
revoke execute on function private.rebuild_recommendations(uuid) from public, anon, authenticated;
