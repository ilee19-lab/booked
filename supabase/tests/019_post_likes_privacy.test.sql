-- T19 · SDD §5.5 (D5, D12c) · C likes B's post; A and C read post_likes: each sees only their own like rows;
-- like_count is correct.
begin;
select plan(5);
\ir _fixtures/users_a_e.psql
\ir _fixtures/books_posts.psql

select pg_temp.as_user(pg_temp.uid('c'));
select lives_ok($$insert into public.post_likes (post_id) values ('00000000-0000-4000-8000-00000000f0bb')$$,
  'T19.01 C likes B''s post');
select is((select count(*)::int from public.post_likes), 1, 'T19.02 C sees exactly one row: C''s own like');
select is((select like_count from public.posts where id = pg_temp.post('b')), 1, 'T19.03 like_count is 1');
select pg_temp.as_user(pg_temp.uid('a'));
select is((select count(*)::int from public.post_likes where post_id = pg_temp.post('b')), 0,
  'T19.04 A sees no like rows for B''s post');
select throws_ok($$insert into public.post_likes (post_id) values ('00000000-0000-4000-8000-00000000f0bb')$$,
  '42501', null, 'T19.05 (additional) A cannot like a post A cannot see');
select pg_temp.as_owner();

select * from finish();
rollback;
