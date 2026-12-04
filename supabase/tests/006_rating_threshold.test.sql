-- T6 · SDD §9.4 (D4, D4a) · A calls book_rating_stats for a book rated by B and one other user:
-- no average and no exact count.
begin;
select plan(5);
\ir _fixtures/users_a_e.psql
insert into public.books (id, title, authors) values ('00000000-0000-4000-8000-000000000601', 'Two Ratings', '{X}');
insert into public.posts (author_id, book_id, post_type, rating, body) values
  (pg_temp.uid('b'), '00000000-0000-4000-8000-000000000601', 'review', 5, 'B private review'),
  (pg_temp.uid('e'), '00000000-0000-4000-8000-000000000601', 'review', 1, null);

select pg_temp.as_user(pg_temp.uid('a'));
select is((select count(*)::int from public.book_rating_stats(array['00000000-0000-4000-8000-000000000601'::uuid])), 1,
  'T6.01 one row for the book');
select is((select rating_count from public.book_rating_stats(array['00000000-0000-4000-8000-000000000601'::uuid])), null::int,
  'T6.02 no exact count below 3 ratings');
select is((select rating_average from public.book_rating_stats(array['00000000-0000-4000-8000-000000000601'::uuid])), null::numeric,
  'T6.03 no average below 3 ratings');
-- Control: a third rating crosses the threshold, so the nulls above are the threshold, not missing data.
select pg_temp.as_owner();
insert into public.posts (author_id, book_id, post_type, rating) values
  (pg_temp.uid('c'), '00000000-0000-4000-8000-000000000601', 'review', 3);
select pg_temp.as_user(pg_temp.uid('a'));
select is((select rating_count from public.book_rating_stats(array['00000000-0000-4000-8000-000000000601'::uuid])), 3,
  'T6.04 control: at 3 ratings the count appears (and includes private B)');
select is((select rating_average from public.book_rating_stats(array['00000000-0000-4000-8000-000000000601'::uuid])), 3.00::numeric,
  'T6.05 control: average (5+1+3)/3');
select pg_temp.as_owner();

select * from finish();
rollback;
