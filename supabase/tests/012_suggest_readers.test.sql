-- T12 · SDD §9.4 · A calls suggest_readers(): never returns A, B (private), D (blocked by A), or anyone who blocked A;
-- no bio or preference list beyond shared tags.
begin;
select plan(5);
\ir _fixtures/users_a_e.psql

-- F blocks A (an extra user for the "anyone who blocked A" case).
insert into auth.users (id, email, raw_user_meta_data) values
  (pg_temp.uid('f'), 'fx_f@example.test', '{"username":"fx_f","display_name":"Reader F","age_confirmed":"true"}');
insert into public.blocks (blocker_id, blocked_id) values (pg_temp.uid('f'), pg_temp.uid('a'));
insert into public.tags (tag_type, name, slug) values ('genre', 'Shared', 't12-shared'), ('genre', 'Only C', 't12-only-c');
-- Everyone shares one tag with A; C also has a tag A does not have.
insert into public.user_preferences (user_id, tag_id, is_manual)
select u, (select id from public.tags where slug = 't12-shared'), true
from unnest(array[pg_temp.uid('a'), pg_temp.uid('b'), pg_temp.uid('c'), pg_temp.uid('d'), pg_temp.uid('e'), pg_temp.uid('f')]) u;
insert into public.user_preferences (user_id, tag_id, is_manual)
select pg_temp.uid('c'), id, true from public.tags where slug = 't12-only-c';
update public.profiles set bio = 'C secret bio' where id = pg_temp.uid('c');

select pg_temp.as_user(pg_temp.uid('a'));
select set_eq('select username::text from public.suggest_readers()', array['fx_c', 'fx_e'],
  'T12.01 only C and E are suggested: not A, not private B, not blocked D, not F who blocked A');
select is((select shared_tags from public.suggest_readers() where username = 'fx_c'), array['Shared'],
  'T12.02 C''s entry lists only the shared tag, not C''s other preferences');
select pg_temp.as_owner();
select is((select array_agg(n order by o) from pg_proc p, unnest(p.proargnames, p.proargmodes) with ordinality a(n, m, o)
            where p.oid = 'public.suggest_readers(integer)'::regprocedure and m = 't'),
  array['username', 'display_name', 'avatar_path', 'shared_tags', 'shared_count'],
  'T12.03 the result type has no bio, id or preference-list column');
-- Private B is excluded by suggest_readers itself (D6 proposed); check B also when B is a mutual match for C.
select pg_temp.as_user(pg_temp.uid('c'));
select ok(not exists (select 1 from public.suggest_readers() where username = 'fx_b'),
  'T12.04 private B is not suggested even to C, B''s accepted follower');
select ok(not exists (select 1 from public.suggest_readers() where username = 'fx_c'), 'T12.05 the caller is never suggested to themself');
select pg_temp.as_owner();

select * from finish();
rollback;
