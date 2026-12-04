-- T17 · SDD §5.5 (D2) · A posts a rating-only review: absent from every user's feed; included in book_rating_stats().
begin;
select plan(5);
\ir _fixtures/users_a_e.psql
\ir _fixtures/books_posts.psql

select pg_temp.as_user(pg_temp.uid('a'));
select lives_ok($$insert into public.posts (book_id, post_type, rating)
                  values ('00000000-0000-4000-8000-0000000000b2', 'review', 2)$$,
  'T17.01 A posts a rating-only review (no body)');
select pg_temp.as_owner();
create temp table rating_only as
  select id from public.posts where author_id = pg_temp.uid('a') and book_id = pg_temp.book(2) and body is null;
grant select on rating_only to authenticated;

create function pg_temp.users_seeing_post() returns setof text language plpgsql as $f$
declare l text;
begin
  foreach l in array array['a', 'b', 'c', 'd', 'e'] loop
    perform pg_temp.as_user(pg_temp.uid(l));
    if exists (select 1 from public.get_feed(null, null, 50) where post_id = (select id from rating_only)) then
      return next l;
    end if;
  end loop;
  perform pg_temp.as_owner();
end $f$;
select is((select count(*)::int from rating_only), 1, 'T17.02a the rating-only review was stored');
select is_empty('select * from pg_temp.users_seeing_post()', 'T17.02 the rating-only review is in no user''s feed (A-E)');

insert into public.posts (author_id, book_id, post_type, rating) values
  (pg_temp.uid('c'), pg_temp.book(2), 'review', 4), (pg_temp.uid('e'), pg_temp.book(2), 'review', 3);
select pg_temp.as_user(pg_temp.uid('c'));
select is((select rating_count from public.book_rating_stats(array[pg_temp.book(2)])), 3,
  'T17.03 book_rating_stats counts it (3 ratings including the rating-only review)');
select is((select rating_average from public.book_rating_stats(array[pg_temp.book(2)])), 3.00::numeric,
  'T17.04 and averages it ((2+4+3)/3)');
select pg_temp.as_owner();

select * from finish();
rollback;
