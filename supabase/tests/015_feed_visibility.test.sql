-- T15 · SDD §9.4 · A, C, and D each call get_feed(): C sees B's posts; A and D do not; D sees none of A's posts.
begin;
select plan(6);
\ir _fixtures/users_a_e.psql
\ir _fixtures/books_posts.psql

create function pg_temp.feed_has(p_post uuid) returns boolean language sql as $f$
  select exists (select 1 from public.get_feed(null, null, 50) where post_id = p_post) $f$;

select pg_temp.as_user(pg_temp.uid('c'));
select ok(pg_temp.feed_has(pg_temp.post('b')), 'T15.01 C (accepted follower) sees private B''s post');
select ok(pg_temp.feed_has(pg_temp.post('a')), 'T15.02 control: C sees public A''s post');
select pg_temp.as_user(pg_temp.uid('a'));
select ok(not pg_temp.feed_has(pg_temp.post('b')), 'T15.03 A does not see B''s post');
select ok(not pg_temp.feed_has(pg_temp.post('d')), 'T15.04 (additional) A does not see D''s post (A blocked D)');
select pg_temp.as_user(pg_temp.uid('d'));
select ok(not pg_temp.feed_has(pg_temp.post('b')), 'T15.05 D does not see B''s post');
select ok(not pg_temp.feed_has(pg_temp.post('a')), 'T15.06 D sees none of A''s posts');
select pg_temp.as_owner();

select * from finish();
rollback;
