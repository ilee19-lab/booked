-- T21 · SDD §5.5 · Book K with reviews by B (private, 4, with text), A (5) and E (3).
-- (a) A reads K's reviews: A's and E's, no row from B. (b) C (B's accepted follower) gets B's full text.
-- (c) A calls book_rating_stats(K): count 3, average 4.0, including B's rating.
begin;
select plan(4);
\ir _fixtures/users_a_e.psql
insert into public.books (id, title, authors) values ('00000000-0000-4000-8000-000000002101', 'Book K', '{K}');
insert into public.posts (author_id, book_id, post_type, rating, body) values
  (pg_temp.uid('b'), '00000000-0000-4000-8000-000000002101', 'review', 4, 'B private text'),
  (pg_temp.uid('a'), '00000000-0000-4000-8000-000000002101', 'review', 5, 'A text'),
  (pg_temp.uid('e'), '00000000-0000-4000-8000-000000002101', 'review', 3, 'E text');

select pg_temp.as_user(pg_temp.uid('a'));
select set_eq($$select author_id from public.posts where book_id = '00000000-0000-4000-8000-000000002101'$$,
  array[pg_temp.uid('a'), pg_temp.uid('e')], 'T21.01 (a) A gets A''s and E''s reviews, no row from B');
select pg_temp.as_user(pg_temp.uid('c'));
select is((select body from public.posts where book_id = '00000000-0000-4000-8000-000000002101' and author_id = pg_temp.uid('b')),
  'B private text', 'T21.02 (b) C, B''s accepted follower, reads B''s full text');
select pg_temp.as_user(pg_temp.uid('a'));
select is((select rating_count from public.book_rating_stats(array['00000000-0000-4000-8000-000000002101'::uuid])), 3,
  'T21.03 (c) count is 3, including private B');
select is((select rating_average from public.book_rating_stats(array['00000000-0000-4000-8000-000000002101'::uuid])), 4.00::numeric,
  'T21.04 (c) average is 4.0');
select pg_temp.as_owner();

select * from finish();
rollback;
