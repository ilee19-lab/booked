-- T32 · Username availability function (migration 10, decision I-1)
-- Run with: supabase test db   (pgTAP; each file runs in its own transaction and is rolled back)
begin;
select plan(36);

-- Fixtures (as the migration owner): two accounts created through the real sign-up path
insert into auth.users (id, email, raw_user_meta_data) values
  ('00000000-0000-0000-0000-0000000032a1', 't32a@example.test', '{"username":"reader_alpha","display_name":"Alpha","age_confirmed":"true"}'),
  ('00000000-0000-0000-0000-0000000032b2', 't32b@example.test', '{"username":"quiet_reader","display_name":"Quiet","age_confirmed":"true"}');
update public.profiles set visibility = 'private' where username = 'quiet_reader';

-- 1. Shape: returns exactly one boolean, nothing else ------------------------------------------
select ok(to_regprocedure('public.is_username_available(text)') is not null, 'T32.01 function exists with signature (text)');
select is((select prorettype::regtype::text from pg_proc where oid = 'public.is_username_available(text)'::regprocedure), 'boolean', 'T32.02 returns boolean');
select is((select proretset from pg_proc where oid = 'public.is_username_available(text)'::regprocedure), false, 'T32.03 returns a single value, not a set');
select is((select proargmodes from pg_proc where oid = 'public.is_username_available(text)'::regprocedure), null::"char"[], 'T32.04 no OUT/TABLE columns');
select is((select prosecdef from pg_proc where oid = 'public.is_username_available(text)'::regprocedure), true, 'T32.05 SECURITY DEFINER (anon has no table access)');
select ok((select 'search_path=""' = any(proconfig) from pg_proc where oid = 'public.is_username_available(text)'::regprocedure), 'T32.06 fixed empty search_path');
select ok((select prosrc ~ 'operator\(extensions\.=\)' from pg_proc where oid = 'public.is_username_available(text)'::regprocedure),
          'T32.06b compares with the citext operator explicitly (a bare = resolves to text = text under search_path = "")');

-- 2. Privileges -------------------------------------------------------------------------------
select ok(not exists (select 1 from pg_proc p, aclexplode(p.proacl) a
                      where p.oid = 'public.is_username_available(text)'::regprocedure and a.grantee = 0),
          'T32.07 PUBLIC has no EXECUTE');
select ok(has_function_privilege('anon', 'public.is_username_available(text)', 'EXECUTE'), 'T32.08 anon may EXECUTE');
select ok(has_function_privilege('authenticated', 'public.is_username_available(text)', 'EXECUTE'), 'T32.09 authenticated may EXECUTE');
select is(
  (select array_agg(p.oid::regprocedure::text order by 1) from pg_proc p
     join pg_namespace n on n.oid = p.pronamespace
    where n.nspname in ('public', 'private') and has_function_privilege('anon', p.oid, 'EXECUTE')),
  array['is_username_available(text)'],
  'T32.10 it is the ONLY public/private function anon may execute (D17 exception is exactly one function)');

-- 3. Guest (anon) checks ------------------------------------------------------------------------
set local role anon;
select set_config('request.jwt.claims', '{"role":"anon"}', true);
select is(public.is_username_available('fresh_name'), true,  'T32.11 guest: free username -> true');
select is(public.is_username_available('reader_alpha'), false, 'T32.12 guest: taken username -> false');
select is(public.is_username_available('quiet_reader'), false, 'T32.13 guest: private account username is reported taken (uniqueness), nothing more');
select is(public.is_username_available('  fresh_name  '), false, 'T32.14 guest: whitespace is not trimmed: sign-up would reject it too (no DB normalization)');
select throws_ok('select * from public.profiles', '42501', null, 'T32.15 guest still cannot read profiles');
select throws_ok($$select * from public.get_profile_card('reader_alpha')$$, '42501', null, 'T32.16 guest still cannot call get_profile_card');

-- 4. Invalid input: always false, never an error ----------------------------------------------
select is(public.is_username_available(null), false, 'T32.17 null -> false');
select is(public.is_username_available(''), false, 'T32.18 empty -> false');
select is(public.is_username_available('ab'), false, 'T32.19 too short -> false');
select is(public.is_username_available(repeat('a', 31)), false, 'T32.20 too long -> false');
select is(public.is_username_available(repeat('a', 5000)), false, 'T32.21 oversized input -> false');
select is(public.is_username_available('Reader_Alpha'), false, 'T32.22 uppercase -> false (cannot be registered)');
select is(public.is_username_available('bad-name'), false, 'T32.23 hyphen -> false');
select is(public.is_username_available(E'fresh_name\n'), false, 'T32.24 control character -> false');
select lives_ok($$select public.is_username_available($q$'; select * from public.profiles; --$q$)$$, 'T32.25 injection-style input does not raise');

-- 5. No information beyond one bit ---------------------------------------------------------------
select is(public.is_username_available('reader_%'), false, 'T32.26 wildcard is invalid input, not a pattern');
select is(public.is_username_available('reader_al'), true, 'T32.27 prefix of an existing name is free: exact match only');
select is(public.is_username_available('reader_alpha_x'), true, 'T32.28 extension of an existing name is free: exact match only');

-- 5b. The unique constraint is the final authority (advisory check, then a race) -------------------
reset role;
select is(public.is_username_available('race_name'), true, 'T32.32 race_name is free before either sign-up');
select lives_ok($$insert into auth.users (id, email, raw_user_meta_data) values
  ('00000000-0000-0000-0000-0000000032c3', 't32c@example.test', '{"username":"race_name","display_name":"First","age_confirmed":"true"}')$$,
  'T32.33 first sign-up with race_name succeeds');
select throws_ok($$insert into auth.users (id, email, raw_user_meta_data) values
  ('00000000-0000-0000-0000-0000000032d4', 't32d@example.test', '{"username":"race_name","display_name":"Second","age_confirmed":"true"}')$$,
  '23505', null, 'T32.34 second sign-up with the same name fails on the unique constraint despite the earlier "available"');
select is(public.is_username_available('race_name'), false, 'T32.35 race_name now reported taken');

-- 6. Signed-in checks ----------------------------------------------------------------------------
reset role;
set local role authenticated;
select set_config('request.jwt.claims', '{"sub":"00000000-0000-0000-0000-0000000032a1","role":"authenticated"}', true);
select set_config('request.jwt.claim.sub', '00000000-0000-0000-0000-0000000032a1', true);
select is(public.is_username_available('fresh_name'), true, 'T32.29 signed-in: free -> true');
select is(public.is_username_available('reader_alpha'), false, 'T32.30 signed-in: own username -> false');
select is(public.is_username_available('quiet_reader'), false, 'T32.31 signed-in: another account -> false');
reset role;

select * from finish();
rollback;
