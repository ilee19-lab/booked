-- T22 · SDD §5.5 (D12, D12b) · A blocks D. (a) D calls get_profile_card('a'). (b) A calls get_profile_card('d').
-- (c) D reads A's comment on E's public post. (d) A calls get_blocked_users().
begin;
select plan(8);
\ir _fixtures/users_a_e.psql
\ir _fixtures/books_posts.psql
insert into public.comments (post_id, author_id, body) values (pg_temp.post('e'), pg_temp.uid('a'), 'A comments on E');

select pg_temp.as_user(pg_temp.uid('d'));
select is((select count(*)::int from public.get_profile_card('fx_a')), 0, 'T22.01 (a) D gets no card for A');
select is((select count(*)::int from public.get_profile_card('no_such_user')), 0,
  'T22.02 (a) the same result as an unknown username');
select is((select count(*)::int from public.comments where post_id = pg_temp.post('e') and author_id = pg_temp.uid('a')), 0,
  'T22.03 (c) D cannot read A''s comment on E''s post (table)');
select ok(not exists (select 1 from public.get_comments(pg_temp.post('e')) where body = 'A comments on E'),
  'T22.04 (c) D cannot read A''s comment on E''s post (get_comments)');
select pg_temp.as_user(pg_temp.uid('a'));
select is((select count(*)::int from public.get_profile_card('fx_d')), 0, 'T22.05 (b) A gets no card for D');
select results_eq('select blocked_user_id, username::text from public.get_blocked_users()',
  $$values ('00000000-0000-4000-8000-0000000000dd'::uuid, 'fx_d')$$, 'T22.06 (d) A''s blocked list is exactly D');
select pg_temp.as_owner();
select is((select array_agg(n order by o) from pg_proc p, unnest(p.proargnames, p.proargmodes) with ordinality a(n, m, o)
            where p.oid = 'public.get_blocked_users()'::regprocedure and m = 't'),
  array['blocked_user_id', 'username', 'display_name', 'avatar_path', 'blocked_at'],
  'T22.07 (d) exactly five fields: id, username, display name, avatar path, date blocked');
select pg_temp.as_user(pg_temp.uid('e'));
select ok(exists (select 1 from public.get_comments(pg_temp.post('e')) where body = 'A comments on E'),
  'T22.08 control: E (no block) sees A''s comment');
select pg_temp.as_owner();

select * from finish();
rollback;
