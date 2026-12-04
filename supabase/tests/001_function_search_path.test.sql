-- T1 · SDD §9.4 · Catalog check: every SECURITY DEFINER function has search_path='' (hardening item 2).
-- Scope: functions in public and private created by the migrations (extension-owned functions excluded).
begin;
select plan(3);
\ir _fixtures/users_a_e.psql

create temp view app_functions as
  select p.oid, p.oid::regprocedure::text as signature, p.prosecdef, p.proconfig
  from pg_proc p join pg_namespace n on n.oid = p.pronamespace
  where n.nspname in ('public', 'private')
    and not exists (select 1 from pg_depend d where d.objid = p.oid and d.deptype = 'e');

select ok((select count(*) from app_functions where prosecdef) >= 14,
  'T1.01 the check is not vacuous: at least 14 DEFINER functions are present');
select is_empty($$select signature from app_functions
                  where prosecdef and not ('search_path=""' = any(coalesce(proconfig, '{}')))$$,
  'T1.02 every DEFINER function pins search_path to empty (zero exceptions)');
-- Hardening item 2 also asks every function to be fully qualified; INVOKER functions pin it too.
select is_empty($$select signature from app_functions
                  where not ('search_path=""' = any(coalesce(proconfig, '{}')))$$,
  'T1.03 every application function (DEFINER or INVOKER) pins search_path to empty');

select * from finish();
rollback;
