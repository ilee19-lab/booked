-- T16 · SDD §9.4 · anon calls any RPC or reads any table: permission denied or zero rows.
-- DATABASE PERMISSION PART ONLY. Black-box Data API checks with the anon key are deferred to OPS-1 (owner condition 3).
-- The approved I-1 exception (is_username_available) is covered by T32.
begin;
select plan(5);
\ir _fixtures/users_a_e.psql

select is((select count(*)::int from pg_tables where schemaname = 'public'), 16, 'T16.01 all 16 tables are checked');
select is_empty($$select c.relname from pg_class c
                  where c.relnamespace = 'public'::regnamespace and c.relkind in ('r', 'p', 'v', 'm')
                    and (has_table_privilege('anon', c.oid, 'SELECT') or has_table_privilege('anon', c.oid, 'INSERT')
                      or has_table_privilege('anon', c.oid, 'UPDATE') or has_table_privilege('anon', c.oid, 'DELETE')
                      or has_any_column_privilege('anon', c.oid, 'SELECT,INSERT,UPDATE'))$$,
  'T16.02 anon holds no table or column privilege on any public table');

-- Behavior: read every table as anon; each must be denied (or return zero rows).
create function pg_temp.anon_readable_tables() returns setof text language plpgsql as $f$
declare t text; n bigint;
begin
  for t in select tablename from pg_tables where schemaname = 'public' order by 1 loop
    begin
      execute format('select count(*) from public.%I', t) into n;
      if n > 0 then return next t; end if;
    exception when insufficient_privilege then null;
    end;
  end loop;
end $f$;
select pg_temp.as_anon();
select is_empty($$select * from pg_temp.anon_readable_tables()$$, 'T16.03 anon reads zero rows from every table');

create function pg_temp.anon_callable_rpcs() returns setof text language plpgsql as $f$
declare c text;
begin
  foreach c in array array[
    'select public.get_profile_card(''fx_a'')', 'select public.get_feed()', 'select public.submit_quiz(array[1])',
    'select public.refresh_recommendations()', 'select public.suggest_readers()',
    'select public.book_rating_stats(array[gen_random_uuid()])', 'select public.get_blocked_users()',
    'select public.get_comments(gen_random_uuid())', 'select public.get_follow_list(''fx_a'', ''followers'')'] loop
    begin
      execute c;
      return next c;
    exception when insufficient_privilege then null;
    end;
  end loop;
end $f$;
select is_empty($$select * from pg_temp.anon_callable_rpcs()$$, 'T16.04 every client RPC is permission denied for anon');
select throws_ok($$insert into public.posts (book_id, post_type, rating) values (gen_random_uuid(), 'review', 5)$$,
  '42501', null, 'T16.05 anon cannot write');
select pg_temp.as_owner();

select * from finish();
rollback;
