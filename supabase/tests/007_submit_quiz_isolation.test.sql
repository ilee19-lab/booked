-- T7 · SDD §9.4 · A calls submit_quiz: only A's rows change; row counts for B through E unchanged.
begin;
select plan(6);
\ir _fixtures/users_a_e.psql
\ir _fixtures/quiz_basic.psql

-- Give B and C existing quiz data so there is something that could be (wrongly) touched.
insert into public.quiz_answers (user_id, option_id, question_id)
select u, pg_temp.opt('g2'), (select question_id from public.quiz_options where id = pg_temp.opt('g2'))
from unnest(array[pg_temp.uid('b'), pg_temp.uid('c')]) u;
insert into public.user_preferences (user_id, tag_id, quiz_weight)
select u, (select id from public.tags where slug = 'qz-g2'), 1 from unnest(array[pg_temp.uid('b'), pg_temp.uid('c')]) u;
insert into public.recommendations (user_id, book_id, score, matched_tag_ids)
select u, '00000000-0000-4000-8000-0000000007b2', 1, '{}' from unnest(array[pg_temp.uid('b'), pg_temp.uid('c')]) u;

create temp table others_before as
  select u.id, (select count(*) from public.quiz_answers x where x.user_id = u.id) as answers,
         (select count(*) from public.user_preferences x where x.user_id = u.id) as prefs,
         (select string_agg(x.tag_id || ':' || x.quiz_weight || ':' || x.is_manual, ',' order by x.tag_id)
            from public.user_preferences x where x.user_id = u.id) as pref_rows,
         (select count(*) from public.recommendations x where x.user_id = u.id) as recs,
         (select onboarding_completed_at from public.profiles x where x.id = u.id) as onboarded
  from (select pg_temp.uid(l) as id from unnest(array['b', 'c', 'd', 'e']) l) u;
grant select on others_before to authenticated;

select pg_temp.as_user(pg_temp.uid('a'));
select lives_ok(format('select public.submit_quiz(array[%s, %s])', pg_temp.opt('g1'), pg_temp.opt('s1')),
  'T7.01 A submits valid answers');
select pg_temp.as_owner();

select is((select count(*)::int from public.quiz_answers where user_id = pg_temp.uid('a')), 2, 'T7.02 A has 2 answers');
select ok((select onboarding_completed_at is not null from public.profiles where id = pg_temp.uid('a')),
  'T7.03 A''s onboarding is marked complete');
select is((select count(*)::int from public.recommendations where user_id = pg_temp.uid('a')), 1,
  'T7.04 A''s recommendations were rebuilt (the G1 book)');
select is_empty($$
  select id from others_before
  except
  select u.id from (select pg_temp.uid(l) as id from unnest(array['b', 'c', 'd', 'e']) l) u, others_before o
  where o.id = u.id
    and o.answers   = (select count(*) from public.quiz_answers x where x.user_id = u.id)
    and o.prefs     = (select count(*) from public.user_preferences x where x.user_id = u.id)
    and o.pref_rows is not distinct from (select string_agg(x.tag_id || ':' || x.quiz_weight || ':' || x.is_manual, ',' order by x.tag_id)
                                            from public.user_preferences x where x.user_id = u.id)
    and o.recs      = (select count(*) from public.recommendations x where x.user_id = u.id)
    and o.onboarded is not distinct from (select onboarding_completed_at from public.profiles x where x.id = u.id)$$,
  'T7.05 B, C, D and E: answers, preferences, recommendations and onboarding are all unchanged');
select is((select count(*)::int from others_before where answers > 0 or prefs > 0 or recs > 0), 3,
  'T7.06 control: B, C (quiz data) and E (preferences) had rows that could have been touched');

select * from finish();
rollback;
