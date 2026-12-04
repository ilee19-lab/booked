-- T10 · SDD §9.4, §9.2 worked example · E retakes the quiz (Before column; new results Z = 2, W = 1, V = 1).
-- Final rows: X removed, V replaced (3 -> 1), Y kept, Z = 2 with its manual flag, W added; no CHECK violation.
begin;
select plan(3);
\ir _fixtures/users_a_e.psql

insert into public.tags (tag_type, name, slug) values
  ('theme', 'T10 X', 't10-x'), ('theme', 'T10 V', 't10-v'), ('theme', 'T10 Y', 't10-y'),
  ('theme', 'T10 Z', 't10-z'), ('theme', 'T10 W', 't10-w');
-- Exactly the "Before" column (E's generic fixture preferences are replaced by it).
delete from public.user_preferences where user_id = pg_temp.uid('e');
insert into public.user_preferences (user_id, tag_id, quiz_weight, is_manual)
select pg_temp.uid('e'), t.id, b.w, b.m
from (values ('t10-x', 2, false), ('t10-v', 3, false), ('t10-y', 0, true), ('t10-z', 1, true)) as b(slug, w, m)
join public.tags t on t.slug = b.slug;

-- One question; option o1 -> Z, W and option o2 -> Z, V, so choosing both gives Z = 2, W = 1, V = 1.
insert into public.quiz_questions (prompt, category, answer_type, min_selections, max_selections)
values ('T10 retake', 'direct', 'multi_choice', 0, null);
insert into public.quiz_options (question_id, label)
select id, l from public.quiz_questions, unnest(array['o1', 'o2']) l where prompt = 'T10 retake';
insert into public.quiz_option_tags (option_id, tag_id)
select o.id, t.id from public.quiz_options o
join public.quiz_questions q on q.id = o.question_id and q.prompt = 'T10 retake'
join (values ('o1', 't10-z'), ('o1', 't10-w'), ('o2', 't10-z'), ('o2', 't10-v')) as m(label, slug) on m.label = o.label
join public.tags t on t.slug = m.slug;

select pg_temp.as_user(pg_temp.uid('e'));
select lives_ok(format('select public.submit_quiz(array[%s])',
                       (select string_agg(o.id::text, ',') from public.quiz_options o
                          join public.quiz_questions q on q.id = o.question_id where q.prompt = 'T10 retake')),
  'T10.01 E retakes the quiz without a CHECK violation');
select pg_temp.as_owner();

select results_eq(
  $$select t.slug, up.quiz_weight::int, up.is_manual from public.user_preferences up join public.tags t on t.id = up.tag_id
     where up.user_id = '00000000-0000-4000-8000-0000000000ee' order by t.slug$$,
  $$values ('t10-v', 1, false), ('t10-w', 1, false), ('t10-y', 0, true), ('t10-z', 2, true)$$,
  'T10.02 final rows match the worked example: V 1/no, W 1/no, Y 0/yes, Z 2/yes');
select is((select count(*)::int from public.user_preferences up join public.tags t on t.id = up.tag_id
            where up.user_id = pg_temp.uid('e') and t.slug = 't10-x'), 0, 'T10.03 X (quiz-only, not chosen again) is removed');

select * from finish();
rollback;
