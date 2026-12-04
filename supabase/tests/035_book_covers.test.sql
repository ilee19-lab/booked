-- T35 · Book cover fields (migration 13, D10 narrowed to the verified seed books, owner decision 2026-12-04)
-- Confirms the three Open Library fields exist with the approved types and rules, and that migration 13 changed no
-- access: readers can read the new columns, nobody but the service role can write books, guests see nothing,
-- and the existing triggers behave as before.
begin;
select plan(26);
\ir _fixtures/users_a_e.psql

-- 1. Columns, types, nullability ------------------------------------------------------------------
select has_column('public', 'books', 'ol_work_id', 'T35.01 books.ol_work_id exists');
select col_type_is('public', 'books', 'ol_work_id', 'text', 'T35.02 ol_work_id is text');
select col_is_null('public', 'books', 'ol_work_id', 'T35.03 ol_work_id is optional');
select has_column('public', 'books', 'cover_id', 'T35.04 books.cover_id exists');
select col_type_is('public', 'books', 'cover_id', 'integer', 'T35.05 cover_id is integer');
select col_is_null('public', 'books', 'cover_id', 'T35.06 cover_id is optional');
select has_column('public', 'books', 'cover_edition_key', 'T35.07 books.cover_edition_key exists');
select col_type_is('public', 'books', 'cover_edition_key', 'text', 'T35.08 cover_edition_key is text');
select hasnt_column('public', 'books', 'page_count_median', 'T35.09 page_count_median is not added (owner decision B)');

-- 2. Integrity rules ---------------------------------------------------------------------------------
insert into public.books (id, title, authors, ol_work_id, cover_id, cover_edition_key)
values ('00000000-0000-4000-8000-000000003501', 'Cover Test One', '{A. Writer}', '/works/OL123W', 456, 'OL789M');
select lives_ok($$insert into public.books (id, title, authors) values ('00000000-0000-4000-8000-000000003502', 'No Cover Yet', '{B. Writer}')$$,
  'T35.10 a book without Open Library fields can still be inserted (placeholder cover)');
select throws_ok($$insert into public.books (title, authors, ol_work_id) values ('Duplicate', '{C}', '/works/OL123W')$$,
  '23505', null, 'T35.11 the same Open Library work cannot be two books (ol_work_id unique)');
select throws_ok($$insert into public.books (title, authors, ol_work_id) values ('Bad key', '{C}', 'OL123W')$$,
  '23514', null, 'T35.12 ol_work_id must use the /works/OL…W form');
select throws_ok($$insert into public.books (title, authors, ol_work_id) values ('Bad key', '{C}', '/works/OL12M')$$,
  '23514', null, 'T35.13 an edition key is rejected as a work key');
select throws_ok($$insert into public.books (title, authors, cover_id) values ('Bad cover', '{C}', 0)$$,
  '23514', null, 'T35.14 cover_id must be positive');
select throws_ok($$insert into public.books (title, authors, cover_edition_key) values ('Bad edition', '{C}', '/books/OL789M')$$,
  '23514', null, 'T35.15 cover_edition_key must use the OL…M form');

-- 3. Access unchanged ------------------------------------------------------------------------------
select ok(has_column_privilege('authenticated', 'public.books', 'cover_id', 'SELECT')
      and has_column_privilege('authenticated', 'public.books', 'ol_work_id', 'SELECT')
      and has_column_privilege('authenticated', 'public.books', 'cover_edition_key', 'SELECT'),
  'T35.16 readers can read the new columns (table-level SELECT from migration 8)');
select ok(not has_table_privilege('authenticated', 'public.books', 'INSERT')
      and not has_table_privilege('authenticated', 'public.books', 'UPDATE')
      and not has_table_privilege('authenticated', 'public.books', 'DELETE'),
  'T35.17 readers still cannot write books');
select ok(not has_column_privilege('authenticated', 'public.books', 'cover_id', 'UPDATE')
      and not has_column_privilege('authenticated', 'public.books', 'ol_work_id', 'UPDATE'),
  'T35.18 no column-level UPDATE was granted on the new columns');
select ok(not has_column_privilege('anon', 'public.books', 'cover_id', 'SELECT')
      and not has_table_privilege('anon', 'public.books', 'SELECT'),
  'T35.19 guests still have no access to books');
select is((select count(*)::int from pg_policies where schemaname = 'public' and tablename = 'books'), 1,
  'T35.20 books still has exactly one policy (books_select)');
select ok((select relrowsecurity from pg_class where oid = 'public.books'::regclass), 'T35.21 RLS still enabled on books');

-- 4. Behavior as a signed-in reader -------------------------------------------------------------------
select pg_temp.as_user(pg_temp.uid('a'));
select is((select cover_id from public.books where id = '00000000-0000-4000-8000-000000003501'), 456,
  'T35.22 a signed-in reader reads cover_id');
select throws_ok($$update public.books set cover_id = 1 where id = '00000000-0000-4000-8000-000000003501'$$,
  '42501', null, 'T35.23 a signed-in reader cannot change a cover');
select pg_temp.as_anon();
select throws_ok($$select cover_id from public.books limit 1$$, '42501', null, 'T35.24 a guest cannot read covers');
select pg_temp.as_owner();

-- 5. Triggers unchanged ----------------------------------------------------------------------------
-- (now() is fixed inside a transaction, so the timestamp trigger is checked by its definition, not its output.)
select ok((select tgattr = ''::int2vector and tgenabled = 'O' from pg_trigger
            where tgrelid = 'public.books'::regclass and tgname = 'books_set_updated_at'),
  'T35.25 books_set_updated_at still fires on every update, including cover changes');
create temp table t35_before as select search_vector from public.books where id = '00000000-0000-4000-8000-000000003501';
update public.books set cover_id = 999 where id = '00000000-0000-4000-8000-000000003501';
select is((select search_vector from public.books where id = '00000000-0000-4000-8000-000000003501'),
          (select search_vector from t35_before), 'T35.26 changing a cover leaves the search index alone');

select * from finish();
rollback;
