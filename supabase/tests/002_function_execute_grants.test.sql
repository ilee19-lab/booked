-- T2 · SDD §9.4 · Catalog check: no function in public or private is executable by anon;
-- trigger functions are not executable by authenticated.
-- Approved exception: public.is_username_available(text) is anon-executable by decision I-1 (migration 10, M-1).
begin;
select plan(7);
\ir _fixtures/users_a_e.psql

create temp view app_functions as
  select p.oid, p.oid::regprocedure::text as signature, n.nspname, p.prorettype = 'trigger'::regtype as is_trigger
  from pg_proc p join pg_namespace n on n.oid = p.pronamespace
  where n.nspname in ('public', 'private')
    and not exists (select 1 from pg_depend d where d.objid = p.oid and d.deptype = 'e');

select is_empty($$select signature from app_functions
                  where has_function_privilege('anon', oid, 'EXECUTE')
                    and signature <> 'is_username_available(text)'$$,
  'T2.01 anon may execute no function in public or private (except the approved I-1 availability check)');
select is_empty($$select signature from app_functions f, aclexplode(coalesce((select proacl from pg_proc where oid = f.oid), '{}')) a
                  where a.grantee = 0$$,
  'T2.02 PUBLIC has no EXECUTE on any application function');
select is((select count(*)::int from app_functions where is_trigger), 7,
  'T2.03 the seven migrated trigger functions are present (D19 trigger not yet migrated)');
select is_empty($$select signature from app_functions
                  where is_trigger and has_function_privilege('authenticated', oid, 'EXECUTE')$$,
  'T2.04 authenticated may execute no trigger function');
select is_empty($$select signature from app_functions
                  where is_trigger and has_function_privilege('anon', oid, 'EXECUTE')$$,
  'T2.05 anon may execute no trigger function');
select is((select array_agg(p.proname::text || '/' || p.pronargs order by p.proname) from app_functions f join pg_proc p on p.oid = f.oid
            where f.nspname = 'public' and has_function_privilege('authenticated', f.oid, 'EXECUTE')),
  array['book_rating_stats/1', 'get_blocked_users/0', 'get_comments/4', 'get_feed/3', 'get_follow_list/4',
        'get_profile_card/1', 'is_username_available/1', 'refresh_recommendations/0', 'submit_quiz/1', 'suggest_readers/1'],
  'T2.06 authenticated may execute exactly the approved client inventory in public');
select is((select array_agg(signature order by signature) from app_functions
            where nspname = 'private' and has_function_privilege('authenticated', oid, 'EXECUTE')),
  array['private.can_view_profile(uuid)', 'private.has_block_with(uuid)'],
  'T2.07 in private, authenticated may execute only the two RLS helpers (needed by policies)');

select * from finish();
rollback;
