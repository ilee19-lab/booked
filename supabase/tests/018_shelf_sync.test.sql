-- T18 · SDD §5.5 (D3, D3a) · A's book is on Read; A posts a progress update; then a finished update.
-- Shelf becomes Currently Reading, then Read. A's earlier review and every earlier update still exist and are unchanged.
begin;
select plan(6);
\ir _fixtures/users_a_e.psql
\ir _fixtures/books_posts.psql

select pg_temp.as_user(pg_temp.uid('a'));
insert into public.shelf_entries (book_id, status) values (pg_temp.book(1), 'read');
insert into public.posts (book_id, post_type, update_type) values (pg_temp.book(1), 'reading_update', 'started');
create temp table earlier as
  select id, post_type, rating, body, update_type, progress_percent, updated_at from public.posts where author_id = auth.uid();
-- started -> currently_reading already; put it back to read to start from the specified state.
update public.shelf_entries set status = 'read' where book_id = pg_temp.book(1);

select lives_ok($$insert into public.posts (book_id, post_type, update_type, progress_percent)
                  values ('00000000-0000-4000-8000-0000000000b1', 'reading_update', 'progress', 40)$$,
  'T18.01 A posts a progress update on a book marked Read');
select is((select status::text from public.shelf_entries where user_id = auth.uid() and book_id = pg_temp.book(1)),
  'currently_reading', 'T18.02 the shelf becomes Currently Reading (a re-read)');
select lives_ok($$insert into public.posts (book_id, post_type, update_type)
                  values ('00000000-0000-4000-8000-0000000000b1', 'reading_update', 'finished')$$,
  'T18.03 A posts a finished update');
select is((select status::text from public.shelf_entries where user_id = auth.uid() and book_id = pg_temp.book(1)),
  'read', 'T18.04 the shelf becomes Read');
select set_eq('select id, post_type, rating, body, update_type, progress_percent, updated_at from public.posts where id in (select id from earlier)',
  'select * from earlier', 'T18.05 A''s earlier review and earlier update are unchanged');
select is((select count(*)::int from public.posts where author_id = auth.uid()), 4,
  'T18.06 every post still exists (review + 3 updates)');
select pg_temp.as_owner();

select * from finish();
rollback;
