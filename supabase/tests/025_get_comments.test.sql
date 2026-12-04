-- T25 · SDD §12.8 (R2, D5, D12) · B (private) comments on A's public post. E (not B's follower) calls get_comments.
-- D (blocked by A) calls it. Then B blocks E, and both call it again.
begin;
select plan(8);
\ir _fixtures/users_a_e.psql
\ir _fixtures/books_posts.psql
insert into public.comments (post_id, author_id, body) values
  (pg_temp.post('a'), pg_temp.uid('b'), 'B on A'), (pg_temp.post('a'), pg_temp.uid('e'), 'E on A');

select is((select array_agg(n order by o) from pg_proc p, unnest(p.proargnames, p.proargmodes) with ordinality a(n, m, o)
            where p.oid = 'public.get_comments(uuid,timestamp with time zone,uuid,integer)'::regprocedure and m = 't'),
  array['comment_id', 'body', 'created_at', 'updated_at', 'author_username', 'author_display_name', 'author_avatar_path',
        'is_own', 'can_delete'],
  'T25.01 exactly the nine listed fields: no author id, bio or visibility');

select pg_temp.as_user(pg_temp.uid('e'));
select results_eq($$select author_username::text, body from public.get_comments('00000000-0000-4000-8000-00000000f0aa') where body = 'B on A'$$,
  $$values ('fx_b', 'B on A')$$, 'T25.02 E (not B''s follower) gets private B''s comment on a public post');
select pg_temp.as_user(pg_temp.uid('d'));
select is_empty($$select * from public.get_comments('00000000-0000-4000-8000-00000000f0aa')$$, 'T25.03 D (blocked by A) gets nothing');
select pg_temp.as_user(pg_temp.uid('b'));
select ok(exists (select 1 from public.get_comments(pg_temp.post('a')) where body = 'E on A'), 'T25.04 control: before the block, B sees E''s comment');

insert into public.blocks (blocked_id) values (pg_temp.uid('e'));
select ok(not exists (select 1 from public.get_comments(pg_temp.post('a')) where body = 'E on A'), 'T25.05 after B blocks E, B does not see E''s comment');
select ok(exists (select 1 from public.get_comments(pg_temp.post('a')) where body = 'B on A'), 'T25.06 B still sees B''s own comment');
select pg_temp.as_user(pg_temp.uid('e'));
select ok(not exists (select 1 from public.get_comments(pg_temp.post('a')) where body = 'B on A'), 'T25.07 after the block, E does not see B''s comment');
select ok(exists (select 1 from public.get_comments(pg_temp.post('a')) where body = 'E on A'), 'T25.08 E still sees E''s own comment');
select pg_temp.as_owner();

select * from finish();
rollback;
