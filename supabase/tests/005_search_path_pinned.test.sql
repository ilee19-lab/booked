-- T5 · SDD §9.4 · A creates a temporary table named profiles, then calls get_profile_card: result unaffected.
begin;
select plan(4);
\ir _fixtures/users_a_e.psql

select pg_temp.as_user(pg_temp.uid('a'));
select lives_ok($$create temp table profiles (id uuid, username text, display_name text, avatar_path text,
                    visibility text, bio text)$$,
  'T5.01 A can create a temporary table named profiles');
insert into pg_temp.profiles values (pg_temp.uid('c'), 'fx_c', 'HIJACKED', 'evil.png', 'public', null);
set local search_path = pg_temp, public, extensions;
select is((select display_name from public.get_profile_card('fx_c')), 'Reader C',
  'T5.02 the card ignores the shadow table even with pg_temp first on the caller''s search_path');
select is((select avatar_path from public.get_profile_card('fx_c')), null::text, 'T5.03 no value leaks from the shadow table');
select is((select count(*)::int from public.get_profile_card('fx_b')), 1,
  'T5.04 other cards still resolve from the real table');
reset search_path;
select pg_temp.as_owner();

select * from finish();
rollback;
