-- T8 · SDD §9.4, §9.3 · submit_quiz with two options on a single-choice question; with a required question missing;
-- with an option from an inactive question; with a duplicate: error each time; A's earlier answers unchanged.
begin;
select plan(8);
\ir _fixtures/users_a_e.psql
\ir _fixtures/quiz_basic.psql

select pg_temp.as_user(pg_temp.uid('a'));
select lives_ok(format('select public.submit_quiz(array[%s, %s])', pg_temp.opt('g1'), pg_temp.opt('s1')),
  'T8.01 A''s earlier valid submission');
create temp table a_before as select option_id from public.quiz_answers where user_id = auth.uid();

select throws_ok(format('select public.submit_quiz(array[%s, %s, %s])', pg_temp.opt('g1'), pg_temp.opt('s1'), pg_temp.opt('s2')),
  '22023', null, 'T8.02 two options on a single-choice question are rejected');
select throws_ok(format('select public.submit_quiz(array[%s])', pg_temp.opt('s2')),
  '22023', null, 'T8.03 a missing required question is rejected');
select throws_ok(format('select public.submit_quiz(array[%s, %s])', pg_temp.opt('g1'), pg_temp.opt('i1')),
  '22023', 'One or more answers are not valid', 'T8.04 an option from an inactive question is rejected');
select throws_ok(format('select public.submit_quiz(array[%s, %s])', pg_temp.opt('g1'), pg_temp.opt('g1')),
  '22023', 'Duplicate answers are not allowed', 'T8.05 a duplicate option is rejected');
select throws_ok('select public.submit_quiz(array[2147483647])', '22023', 'One or more answers are not valid',
  'T8.06 (additional) a non-existent option is rejected');

select set_eq('select option_id from public.quiz_answers where user_id = auth.uid()', 'select option_id from a_before',
  'T8.07 A''s earlier answers are unchanged after every rejected call');
select is((select count(*)::int from a_before), 2, 'T8.08 control: the earlier answers were really there (2)');
select pg_temp.as_owner();

select * from finish();
rollback;
