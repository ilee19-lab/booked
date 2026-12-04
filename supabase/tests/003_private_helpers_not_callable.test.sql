-- T3 · SDD §9.4 · "Call can_view_profile through the Data API: not found or permission denied."
-- DATABASE PERMISSION PART ONLY. The black-box Data API call (HTTP, anon key and a user session) is deferred to OPS-1
-- (owner condition 3). Here: the helper lives in the non-exposed private schema and no client can reach it directly.
begin;
select plan(8);
\ir _fixtures/users_a_e.psql

select ok(to_regprocedure('private.can_view_profile(uuid)') is not null, 'T3.01 can_view_profile exists in private');
select ok(to_regprocedure('public.can_view_profile(uuid)') is null,
  'T3.02 there is no public.can_view_profile for the Data API (exposed schemas: public, graphql_public) to serve');
select ok(to_regprocedure('public.has_block_with(uuid)') is null and to_regprocedure('public.rebuild_recommendations(uuid)') is null,
  'T3.03 the other private helpers are not in public either');
select ok(not has_schema_privilege('anon', 'private', 'USAGE'), 'T3.04 anon has no USAGE on schema private');
select ok(not has_function_privilege('authenticated', 'private.rebuild_recommendations(uuid)', 'EXECUTE'),
  'T3.05 authenticated cannot execute the private recommendation worker (it takes a user id)');

select pg_temp.as_anon();
select throws_ok($$select private.can_view_profile('00000000-0000-4000-8000-0000000000bb')$$, '42501', null,
  'T3.06 anon: calling private.can_view_profile is permission denied');
select pg_temp.as_user(pg_temp.uid('a'));
select throws_ok($$select private.rebuild_recommendations('00000000-0000-4000-8000-0000000000bb')$$, '42501', null,
  'T3.07 authenticated: calling private.rebuild_recommendations is permission denied');
-- Policies need authenticated to execute can_view_profile; it reveals only facts about the caller's own access.
select is(private.can_view_profile(pg_temp.uid('b')), false,
  'T3.08 even when invoked by policies as A, it answers only for the caller (A cannot view private B)');
select pg_temp.as_owner();

select * from finish();
rollback;
