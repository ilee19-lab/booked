-- Booked. v1.4 | Migration 3 of 9: the 16 tables, in dependency order (SDD §5, §9, §12)
-- Every PK, FK (with delete rule), UNIQUE and CHECK constraint is declared inline.
-- Lines marked "IMPLEMENTATION CHOICE" are details the SDD left open; they change no approved behavior.

-- 1. profiles: one row per account, created by private.handle_new_user() (migration 6).
create table public.profiles (
  id                      uuid primary key references auth.users (id) on delete cascade,
  username                extensions.citext not null unique
                            -- 3-30 characters from [a-z0-9_]; compared as text so uppercase is rejected
                            check (username::text ~ '^[a-z0-9_]{3,30}$'),
  display_name            text not null check (char_length(display_name) between 1 and 50),
  bio                     text check (char_length(bio) <= 300),
  avatar_path             text,                                                 -- D11
  visibility              public.profile_visibility not null default 'public',  -- D1
  age_confirmed_at        timestamptz not null,                                 -- D15
  onboarding_completed_at timestamptz,                                          -- set only by submit_quiz() (R5)
  created_at              timestamptz not null default now(),
  updated_at              timestamptz not null default now()
);

-- 2. books: provider-independent core only.
-- EXCLUDED until D10 passes: ol_work_id (not null, unique), cover_id, cover_edition_key, page_count_median.
create table public.books (
  id                   uuid primary key default gen_random_uuid(),
  title                text not null,
  authors              text[] not null default '{}',
  description          text,                    -- HTML is stripped at import (application side)
  first_published_year smallint,
  search_vector        tsvector,                -- maintained by private.set_books_search_vector() (R3; not a generated column)
  source_fetched_at    timestamptz,
  created_at           timestamptz not null default now(),
  updated_at           timestamptz not null default now()
);

-- 3. tags: shared genre, theme and reading-style vocabulary.
create table public.tags (
  id        integer generated always as identity primary key,
  tag_type  public.tag_type not null,
  name      text not null,
  slug      text not null unique,
  is_active boolean not null default true,
  unique (tag_type, name)
);

-- 4. book_tags
create table public.book_tags (
  book_id uuid    not null references public.books (id) on delete cascade,
  tag_id  integer not null references public.tags (id)  on delete cascade,
  source  text    not null check (source in ('curated', 'subject_suggested')),  -- R7
  primary key (book_id, tag_id)
);

-- 5. quiz_questions: selection limits enforce single vs multiple choice (§9.3).
create table public.quiz_questions (
  id             integer generated always as identity primary key,
  prompt         text not null,
  category       public.quiz_category not null,
  answer_type    public.answer_type not null,
  min_selections smallint not null default 0 check (min_selections >= 0),  -- required means >= 1
  max_selections smallint,                                                  -- null = no limit
  group_no       smallint not null default 1,                               -- IMPLEMENTATION CHOICE: not null with default
  position       smallint not null default 0,                               -- IMPLEMENTATION CHOICE: not null with default
  is_active      boolean not null default true,
  check (max_selections is null or max_selections >= greatest(min_selections, 1)),
  check (answer_type <> 'single_choice' or max_selections = 1),
  check (answer_type <> 'multi_choice' or max_selections is null or max_selections >= 2)
);

-- 6. quiz_options
create table public.quiz_options (
  id          integer generated always as identity primary key,
  question_id integer not null references public.quiz_questions (id) on delete cascade,
  label       text not null,
  image_url   text,
  position    smallint not null default 0,  -- IMPLEMENTATION CHOICE: not null with default
  unique (id, question_id)                  -- target of the quiz_answers composite FK
);

-- 7. quiz_option_tags
create table public.quiz_option_tags (
  option_id integer not null references public.quiz_options (id) on delete cascade,
  tag_id    integer not null references public.tags (id)         on delete cascade,
  primary key (option_id, tag_id)
);

-- 8. quiz_answers: the user's latest answers; written only by submit_quiz().
create table public.quiz_answers (
  user_id     uuid    not null references public.profiles (id) on delete cascade,
  option_id   integer not null,
  question_id integer not null,
  answered_at timestamptz not null default now(),
  primary key (user_id, option_id),
  -- An answer can only point at its own question's option; answered options can never be deleted (R4).
  foreign key (option_id, question_id) references public.quiz_options (id, question_id) on delete restrict
);

-- 9. user_preferences: one row per user and tag, one column per source (§9.2).
create table public.user_preferences (
  user_id     uuid     not null default auth.uid() references public.profiles (id) on delete cascade,
  tag_id      integer  not null references public.tags (id) on delete cascade,
  quiz_weight smallint not null default 0 check (quiz_weight >= 0),  -- written only by submit_quiz()
  is_manual   boolean  not null default false,
  updated_at  timestamptz not null default now(),
  primary key (user_id, tag_id),
  check (quiz_weight > 0 or is_manual)
);

-- 10. shelf_entries
create table public.shelf_entries (
  user_id    uuid not null default auth.uid() references public.profiles (id) on delete cascade,
  book_id    uuid not null references public.books (id) on delete cascade,
  status     public.shelf_status not null,  -- D18, D3, D3a, R6
  added_at   timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  primary key (user_id, book_id)
);

-- 11. posts: reviews and reading updates in one table.
create table public.posts (
  id               uuid primary key default gen_random_uuid(),
  author_id        uuid not null default auth.uid() references public.profiles (id) on delete cascade,
  book_id          uuid not null references public.books (id) on delete restrict,
  post_type        public.post_type not null,
  rating           smallint check (rating between 1 and 5),
  body             text,                                         -- optional for reviews (D2)
  update_type      public.reading_update_type,
  progress_percent smallint check (progress_percent between 0 and 100),
  like_count       integer not null default 0,
  comment_count    integer not null default 0,
  created_at       timestamptz not null default now(),
  updated_at       timestamptz not null default now(),
  check (
    (post_type = 'review'
       and rating is not null
       and update_type is null
       and progress_percent is null
       and (body is null or char_length(body) <= 5000))
    or
    (post_type = 'reading_update'
       and update_type is not null
       and rating is null
       and (body is null or char_length(body) <= 500)
       and (progress_percent is null or update_type = 'progress'))
  )
);

-- 12. post_likes
create table public.post_likes (
  post_id    uuid not null references public.posts (id) on delete cascade,
  user_id    uuid not null default auth.uid() references public.profiles (id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (post_id, user_id)
);

-- 13. comments: flat (D14 default).
create table public.comments (
  id         uuid primary key default gen_random_uuid(),
  post_id    uuid not null references public.posts (id) on delete cascade,
  author_id  uuid not null default auth.uid() references public.profiles (id) on delete cascade,
  body       text not null check (char_length(body) between 1 and 1000),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- 14. follows: status is always set by private.set_follow_status().
create table public.follows (
  follower_id  uuid not null default auth.uid() references public.profiles (id) on delete cascade,
  followee_id  uuid not null references public.profiles (id) on delete cascade,
  status       public.follow_status not null default 'pending',
  created_at   timestamptz not null default now(),
  responded_at timestamptz,
  primary key (follower_id, followee_id),
  check (follower_id <> followee_id)
);

-- 15. blocks: D12
create table public.blocks (
  blocker_id uuid not null default auth.uid() references public.profiles (id) on delete cascade,
  blocked_id uuid not null references public.profiles (id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (blocker_id, blocked_id),
  check (blocker_id <> blocked_id)
);

-- 16. recommendations: rebuildable cache (matched_tag_ids is intentionally not FK-enforced).
create table public.recommendations (
  user_id         uuid     not null references public.profiles (id) on delete cascade,
  book_id         uuid     not null references public.books (id)    on delete cascade,
  score           smallint not null,
  matched_tag_ids integer[] not null default '{}',
  generated_at    timestamptz not null default now(),
  primary key (user_id, book_id)
);
