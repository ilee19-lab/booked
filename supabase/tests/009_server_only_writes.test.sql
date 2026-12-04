-- T9 · SDD §9.4 · A inserts directly into quiz_answers or recommendations, updates user_preferences.quiz_weight,
-- or updates posts.like_count: permission denied.
begin;
select plan(7);
\ir _fixtures/users_a_e.psql
\ir _fixtures/quiz_basic.psql
insert into public.posts (id, author_id, book_id, post_type, rating, body)
values ('00000000-0000-4000-8000-000000000901', pg_temp.uid('a'), '00000000-0000-4000-8000-0000000007b1', 'review', 4, 'A review');
insert into public.user_preferences (user_id, tag_id, is_manual)
select pg_temp.uid('a'), id, true from public.tags where slug = 'qz-g1';

select pg_temp.as_user(pg_temp.uid('a'));
select throws_ok(format('insert into public.quiz_answers (user_id, option_id, question_id) values (auth.uid(), %s, %s)',
                        pg_temp.opt('g1'), (select question_id from public.quiz_options where id = pg_temp.opt('g1'))),
  '42501', null, 'T9.01 direct insert into quiz_answers is denied');
select throws_ok($$insert into public.recommendations (user_id, book_id, score) values (auth.uid(), '00000000-0000-4000-8000-0000000007b2', 99)$$,
  '42501', null, 'T9.02 direct insert into recommendations is denied');
select throws_ok('update public.user_preferences set quiz_weight = 9 where user_id = auth.uid()',
  '42501', null, 'T9.03 updating user_preferences.quiz_weight is denied');
select throws_ok($$insert into public.user_preferences (tag_id, quiz_weight) select id, 5 from public.tags where slug = 'qz-g2'$$,
  '42501', null, 'T9.04 (additional) inserting a quiz_weight is denied');
select throws_ok($$update public.posts set like_count = 1000 where id = '00000000-0000-4000-8000-000000000901'$$,
  '42501', null, 'T9.05 updating posts.like_count is denied (even on A''s own post)');
select throws_ok($$update public.posts set comment_count = 1000 where id = '00000000-0000-4000-8000-000000000901'$$,
  '42501', null, 'T9.06 (additional) updating posts.comment_count is denied');
select pg_temp.as_owner();
select is((select like_count from public.posts where id = '00000000-0000-4000-8000-000000000901'), 0,
  'T9.07 the counter is unchanged');

select * from finish();
rollback;
