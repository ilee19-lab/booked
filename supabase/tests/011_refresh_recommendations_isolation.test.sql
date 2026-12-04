-- T11 · SDD §9.4 · A calls refresh_recommendations(): only A's recommendation rows change.
begin;
select plan(4);
\ir _fixtures/users_a_e.psql
\ir _fixtures/quiz_basic.psql

insert into public.user_preferences (user_id, tag_id, is_manual)
select pg_temp.uid('a'), id, true from public.tags where slug = 'qz-g1';
-- Stale rows for A, and rows for B-E that must survive untouched.
insert into public.recommendations (user_id, book_id, score, matched_tag_ids, generated_at)
select u, '00000000-0000-4000-8000-0000000007b2', 7, '{1}', '2000-01-01'
from unnest(array[pg_temp.uid('a'), pg_temp.uid('b'), pg_temp.uid('c'), pg_temp.uid('d'), pg_temp.uid('e')]) u;
create temp table others_before as
  select * from public.recommendations where user_id <> pg_temp.uid('a');

select pg_temp.as_user(pg_temp.uid('a'));
select lives_ok('select public.refresh_recommendations()', 'T11.01 A refreshes');
select pg_temp.as_owner();

select results_eq($$select book_id, score::int from public.recommendations where user_id = '00000000-0000-4000-8000-0000000000aa'$$,
  $$values ('00000000-0000-4000-8000-0000000007b1'::uuid, 1)$$,
  'T11.02 A''s rows were rebuilt from A''s preferences (stale row replaced)');
select set_eq($$select user_id, book_id, score, matched_tag_ids, generated_at from public.recommendations
                where user_id <> '00000000-0000-4000-8000-0000000000aa'$$,
  'select user_id, book_id, score, matched_tag_ids, generated_at from others_before',
  'T11.03 every other user''s rows are identical, including generated_at');
select is((select count(*)::int from others_before where user_id in (pg_temp.uid('b'), pg_temp.uid('c'), pg_temp.uid('d'), pg_temp.uid('e'))), 4,
  'T11.04 control: B-E had rows (other local users'' rows are also compared in T11.03)');

select * from finish();
rollback;
