-- T34 · Case-insensitive username lookups (migration 12, finding F-1)
-- Confirms get_profile_card and get_follow_list resolve uppercase and lowercase input identically, use the
-- citext unique index, and keep their security settings, grants, return shapes, and privacy behavior.
begin;
select plan(36);

-- Planner helper for this test only (rolled back). Plans under search_path = '' exactly like the functions.
create function pg_temp.plan_of(q text) returns setof text language plpgsql set search_path = '' as $$
begin
  set local enable_seqscan = off;
  return query execute 'explain (costs off) ' || q;
end $$;

-- 1. Preserved function properties ----------------------------------------------------------------
select is((select prosecdef from pg_proc where oid = 'public.get_profile_card(extensions.citext)'::regprocedure), true, 'T34.01 get_profile_card still SECURITY DEFINER');
select is((select prosecdef from pg_proc where oid = 'public.get_follow_list(extensions.citext, text, extensions.citext, integer)'::regprocedure), true, 'T34.02 get_follow_list still SECURITY DEFINER');
select is((select provolatile::text from pg_proc where oid = 'public.get_profile_card(extensions.citext)'::regprocedure), 's', 'T34.03 get_profile_card still STABLE');
select is((select provolatile::text from pg_proc where oid = 'public.get_follow_list(extensions.citext, text, extensions.citext, integer)'::regprocedure), 's', 'T34.04 get_follow_list still STABLE');
select ok((select 'search_path=""' = any(proconfig) from pg_proc where oid = 'public.get_profile_card(extensions.citext)'::regprocedure), 'T34.05 get_profile_card keeps search_path = ''''');
select ok((select 'search_path=""' = any(proconfig) from pg_proc where oid = 'public.get_follow_list(extensions.citext, text, extensions.citext, integer)'::regprocedure), 'T34.06 get_follow_list keeps search_path = ''''');
-- Compared by name and type OID so the result does not depend on the session's search_path.
select ok((select proargnames = array['p_username','user_id','username','display_name','avatar_path','is_private','follower_count','following_count','viewer_follow_status','is_self']
             and proallargtypes::oid[] = array['extensions.citext'::regtype, 'uuid'::regtype, 'extensions.citext'::regtype, 'text'::regtype, 'text'::regtype,
                                               'boolean'::regtype, 'bigint'::regtype, 'bigint'::regtype, 'public.follow_status'::regtype, 'boolean'::regtype]::oid[]
             and proretset
             from pg_proc where oid = 'public.get_profile_card(extensions.citext)'::regprocedure),
          'T34.07 get_profile_card arguments and return columns unchanged');
select ok((select proargnames = array['p_username','p_list_kind','p_after_username','p_limit','username','display_name','avatar_path']
             and proallargtypes::oid[] = array['extensions.citext'::regtype, 'text'::regtype, 'extensions.citext'::regtype, 'integer'::regtype,
                                               'extensions.citext'::regtype, 'text'::regtype, 'text'::regtype]::oid[]
             and proretset
             from pg_proc where oid = 'public.get_follow_list(extensions.citext, text, extensions.citext, integer)'::regprocedure),
          'T34.08 get_follow_list arguments and return columns unchanged');
select ok(has_function_privilege('authenticated', 'public.get_profile_card(extensions.citext)', 'EXECUTE')
      and not has_function_privilege('anon', 'public.get_profile_card(extensions.citext)', 'EXECUTE')
      and not exists (select 1 from pg_proc p, aclexplode(p.proacl) a where p.oid = 'public.get_profile_card(extensions.citext)'::regprocedure and a.grantee = 0),
  'T34.09 get_profile_card grants unchanged (authenticated only; no anon, no PUBLIC)');
select ok(has_function_privilege('authenticated', 'public.get_follow_list(extensions.citext, text, extensions.citext, integer)', 'EXECUTE')
      and not has_function_privilege('anon', 'public.get_follow_list(extensions.citext, text, extensions.citext, integer)', 'EXECUTE')
      and not exists (select 1 from pg_proc p, aclexplode(p.proacl) a where p.oid = 'public.get_follow_list(extensions.citext, text, extensions.citext, integer)'::regprocedure and a.grantee = 0),
  'T34.10 get_follow_list grants unchanged (authenticated only; no anon, no PUBLIC)');

-- 2. Correct operator and index use ---------------------------------------------------------------
select ok((select prosrc ~ 'username operator\(extensions\.=\) p_username' and prosrc !~ 'username = p_username'
             from pg_proc where oid = 'public.get_profile_card(extensions.citext)'::regprocedure),
          'T34.11 get_profile_card compares with the citext = operator');
select ok((select prosrc ~ 'username operator\(extensions\.=\) p_username' and prosrc !~ 'username = p_username'
                  and prosrc !~ 'username > p_after_username'
             from pg_proc where oid = 'public.get_follow_list(extensions.citext, text, extensions.citext, integer)'::regprocedure),
          'T34.12 get_follow_list compares with the citext = and > operators');
select ok(exists (select 1 from pg_temp.plan_of($q$select 1 from public.profiles p where p.username operator(extensions.=) 'Reader_One'::extensions.citext$q$) l
                  where l like '%Index Cond: (username OPERATOR(extensions.=)%'),
          'T34.13 the citext predicate used by both functions is an index condition on profiles_username_key');
select ok(not exists (select 1 from pg_temp.plan_of($q$select 1 from public.profiles p where p.username = 'Reader_One'::extensions.citext$q$) l
                      where l like '%Index Cond%'),
          'T34.14 (regression guard) the old bare = form is only a filter (no index condition) under search_path = ''''');

-- 3. Fixtures ---------------------------------------------------------------------------------------
insert into auth.users (id, email, raw_user_meta_data) values
  ('00000000-0000-0000-0000-0000000034a0', 't34v@example.test', '{"username":"viewer_v","display_name":"Viewer","age_confirmed":"true"}'),
  ('00000000-0000-0000-0000-0000000034a1', 't34o@example.test', '{"username":"reader_one","display_name":"Reader One","age_confirmed":"true"}'),
  ('00000000-0000-0000-0000-0000000034a2', 't34p@example.test', '{"username":"priv_two","display_name":"Private Two","age_confirmed":"true"}'),
  ('00000000-0000-0000-0000-0000000034a3', 't34x@example.test', '{"username":"blocker_x","display_name":"Blocker","age_confirmed":"true"}'),
  ('00000000-0000-0000-0000-0000000034b1', 't34f1@example.test', '{"username":"fan_alpha","display_name":"Fan A","age_confirmed":"true"}'),
  ('00000000-0000-0000-0000-0000000034b2', 't34f2@example.test', '{"username":"fan_bravo","display_name":"Fan B","age_confirmed":"true"}'),
  ('00000000-0000-0000-0000-0000000034b3', 't34f3@example.test', '{"username":"fan_charlie","display_name":"Fan C","age_confirmed":"true"}');
-- reader_one (public) gets three followers; priv_two gets one follower while still public (the set_follow_status
-- trigger decides status), then turns private and receives one pending request.
insert into public.follows (follower_id, followee_id) values
  ('00000000-0000-0000-0000-0000000034b1', '00000000-0000-0000-0000-0000000034a1'),
  ('00000000-0000-0000-0000-0000000034b2', '00000000-0000-0000-0000-0000000034a1'),
  ('00000000-0000-0000-0000-0000000034b3', '00000000-0000-0000-0000-0000000034a1'),
  ('00000000-0000-0000-0000-0000000034b1', '00000000-0000-0000-0000-0000000034a2');
update public.profiles set visibility = 'private' where username = 'priv_two';
insert into public.follows (follower_id, followee_id) values
  ('00000000-0000-0000-0000-0000000034b2', '00000000-0000-0000-0000-0000000034a2');
insert into public.blocks (blocker_id, blocked_id) values
  ('00000000-0000-0000-0000-0000000034a3', '00000000-0000-0000-0000-0000000034a0');

-- 4. Profile card: uppercase, lowercase, mixed case resolve the same -------------------------------
set local role authenticated;
select set_config('request.jwt.claims', '{"sub":"00000000-0000-0000-0000-0000000034a0","role":"authenticated"}', true);
select set_config('request.jwt.claim.sub', '00000000-0000-0000-0000-0000000034a0', true);

select is((select user_id from public.get_profile_card('reader_one')), '00000000-0000-0000-0000-0000000034a1'::uuid, 'T34.15 lowercase finds reader_one');
select is((select user_id from public.get_profile_card('READER_ONE')), '00000000-0000-0000-0000-0000000034a1'::uuid, 'T34.16 uppercase finds the same profile');
select is((select user_id from public.get_profile_card('Reader_One')), '00000000-0000-0000-0000-0000000034a1'::uuid, 'T34.17 mixed case finds the same profile');
select is((select row(c.*)::text from public.get_profile_card('READER_ONE') c),
          (select row(c.*)::text from public.get_profile_card('reader_one') c), 'T34.18 every returned column identical for both cases');
select is((select username::text from public.get_profile_card('READER_ONE')), 'reader_one', 'T34.19 the stored (lowercase) username is returned');
select is((select is_private from public.get_profile_card('PRIV_TWO')), true, 'T34.20 private card still returned (card only) with uppercase input');
select is((select count(*)::int from public.get_profile_card('BLOCKER_X')), 0, 'T34.21 block still hides the card (uppercase)');
select is((select count(*)::int from public.get_profile_card('blocker_x')), 0, 'T34.22 block still hides the card (lowercase)');
select is((select count(*)::int from public.get_profile_card('NO_SUCH_USER')), 0, 'T34.23 unknown username: no row, same as a block');

-- 5. Follow lists: same results for any case, including the cursor --------------------------------
select is((select array_agg(username::text order by username) from public.get_follow_list('READER_ONE', 'followers')),
          array['fan_alpha', 'fan_bravo', 'fan_charlie'], 'T34.24 uppercase owner name returns the follower list');
select is((select array_agg(username::text) from public.get_follow_list('READER_ONE', 'followers')),
          (select array_agg(username::text) from public.get_follow_list('reader_one', 'followers')), 'T34.25 uppercase and lowercase lists identical, same order');
select is((select array_agg(username::text) from public.get_follow_list('reader_one', 'followers', 'FAN_ALPHA')),
          array['fan_bravo', 'fan_charlie'], 'T34.26 uppercase cursor continues after fan_alpha');
select is((select array_agg(username::text) from public.get_follow_list('reader_one', 'followers', 'FAN_ALPHA')),
          (select array_agg(username::text) from public.get_follow_list('reader_one', 'followers', 'fan_alpha')), 'T34.27 cursor case does not change the page');
select is((select array_agg(username::text) from public.get_follow_list('reader_one', 'followers', null, 2)),
          array['fan_alpha', 'fan_bravo'], 'T34.28 limit still applied');
select is((select array_agg(username::text) from public.get_follow_list('FAN_ALPHA', 'following')),
          (select array_agg(username::text) from public.get_follow_list('fan_alpha', 'following')), 'T34.29 following list identical for both cases');
select is((select count(*)::int from public.get_follow_list('PRIV_TWO', 'followers')), 0, 'T34.30 private owner list still hidden from non-follower (uppercase)');
select is((select count(*)::int from public.get_follow_list('priv_two', 'followers')), 0, 'T34.31 private owner list still hidden from non-follower (lowercase)');
select is((select count(*)::int from public.get_follow_list('BLOCKER_X', 'followers')), 0, 'T34.32 blocked owner list still empty');
select is((select count(*)::int from public.get_follow_list('PRIV_TWO', 'requests')), 0, 'T34.33 requests still owner-only');

-- Owner of priv_two sees own requests with either case
select set_config('request.jwt.claims', '{"sub":"00000000-0000-0000-0000-0000000034a2","role":"authenticated"}', true);
select set_config('request.jwt.claim.sub', '00000000-0000-0000-0000-0000000034a2', true);
select is((select array_agg(username::text) from public.get_follow_list('PRIV_TWO', 'requests')),
          array['fan_bravo'], 'T34.34 owner sees pending requests with uppercase own name');
select is((select array_agg(username::text) from public.get_follow_list('PRIV_TWO', 'followers')),
          (select array_agg(username::text) from public.get_follow_list('priv_two', 'followers')), 'T34.35 owner follower list identical for both cases');

-- 6. Guests still cannot call either function -----------------------------------------------------
reset role;
set local role anon;
select throws_ok($$select * from public.get_profile_card('READER_ONE')$$, '42501', null, 'T34.36 anon still cannot call get_profile_card');
reset role;

select * from finish();
rollback;
