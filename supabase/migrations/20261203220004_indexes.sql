-- Booked. v1.4 | Migration 4 of 9: indexes (SDD §5, §12.6)
-- Primary keys and UNIQUE constraints already create their own indexes.

-- books: full-text search (FR-019) and fuzzy title matching
create index books_search_vector_idx on public.books using gin (search_vector);
create index books_title_trgm_idx    on public.books using gin (title extensions.gin_trgm_ops);

-- book_tags: recommendation scoring by tag
create index book_tags_tag_book_idx on public.book_tags (tag_id, book_id);

-- posts: one review per user per book; feed; profile activity; book pages
create unique index posts_one_review_per_book_idx on public.posts (author_id, book_id) where post_type = 'review';
create index posts_feed_idx        on public.posts (created_at desc, id desc);
create index posts_author_idx      on public.posts (author_id, created_at desc);
create index posts_book_review_idx on public.posts (book_id) where post_type = 'review';

-- comments: per-post listing
create index comments_post_idx on public.comments (post_id, created_at);

-- follows: follow-request inbox
create index follows_followee_status_idx on public.follows (followee_id, status);

-- R8 (approved): reverse block lookup and reader matching by tag
create index blocks_blocked_blocker_idx  on public.blocks (blocked_id, blocker_id);
create index user_preferences_tag_idx    on public.user_preferences (tag_id, user_id);
