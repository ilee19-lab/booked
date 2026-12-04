-- T28 · SDD §12.8 (R4, R6, R7) · Delete an answered quiz option; insert into book_tags with source 'manual' and with null;
-- set a shelf status outside the enum: RESTRICT error with the answers intact; both inserts rejected; status rejected.
begin;
select plan(6);
\ir _fixtures/users_a_e.psql
\ir _fixtures/quiz_basic.psql

select pg_temp.as_user(pg_temp.uid('a'));
select public.submit_quiz(array[pg_temp.opt('g1')]);
select pg_temp.as_owner();

select throws_ok(format('delete from public.quiz_options where id = %s', pg_temp.opt('g1')), '23503', null,
  'T28.01 deleting an answered option fails (RESTRICT)');
select is((select count(*)::int from public.quiz_answers where user_id = pg_temp.uid('a') and option_id = pg_temp.opt('g1')), 1,
  'T28.02 the answer is intact');
select throws_ok($$insert into public.book_tags (book_id, tag_id, source)
                   select '00000000-0000-4000-8000-0000000007b1', id, 'manual' from public.tags where slug = 'qz-g2'$$,
  '23514', null, 'T28.03 book_tags source ''manual'' is rejected (CHECK)');
select throws_ok($$insert into public.book_tags (book_id, tag_id, source)
                   select '00000000-0000-4000-8000-0000000007b1', id, null from public.tags where slug = 'qz-g2'$$,
  '23502', null, 'T28.04 book_tags source null is rejected (NOT NULL)');
select pg_temp.as_user(pg_temp.uid('a'));
select throws_ok($$insert into public.shelf_entries (book_id, status) values ('00000000-0000-4000-8000-0000000007b2', 'abandoned')$$,
  '22P02', null, 'T28.05 a shelf status outside the enum is rejected');
select pg_temp.as_owner();
insert into public.shelf_entries (user_id, book_id, status) values (pg_temp.uid('a'), '00000000-0000-4000-8000-0000000007b2', 'read');
select pg_temp.as_user(pg_temp.uid('a'));
select throws_ok($$update public.shelf_entries set status = 'did_not_finish' where book_id = '00000000-0000-4000-8000-0000000007b2'$$,
  '22P02', null, 'T28.06 updating to a status outside the enum is rejected');
select pg_temp.as_owner();

select * from finish();
rollback;
