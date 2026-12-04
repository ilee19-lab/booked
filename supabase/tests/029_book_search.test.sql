-- T29 · SDD §12.8 (R3) · Insert a book; change its authors; search by the new author name and by a stemmed title word.
-- VERIFIED LOCALLY ONLY (owner condition 4): this runs on the local Supabase Postgres. SDD §17.2 also asks for a re-run on
-- the hosted project, which stays outstanding until the owner approves a remote environment.
begin;
select plan(6);
\ir _fixtures/users_a_e.psql
select diag('T29 running on PostgreSQL ' || current_setting('server_version'));

insert into public.books (id, title, authors) values ('00000000-0000-4000-8000-000000002901', 'The Running Foxes', '{Old Writer}');
update public.books set authors = '{Jane Newname}' where id = '00000000-0000-4000-8000-000000002901';

select ok(current_setting('server_version_num')::int >= 170000, 'T29.01 local Postgres is 17 or later (the local Supabase image)');
select pg_temp.as_user(pg_temp.uid('a'));
select is((select count(*)::int from public.books where search_vector @@ plainto_tsquery('simple', 'Newname')), 1,
  'T29.02 found by the new author name');
select is((select count(*)::int from public.books where search_vector @@ plainto_tsquery('english', 'runs')), 1,
  'T29.03 found by a stemmed title word (runs -> run, from Running)');
select is((select count(*)::int from public.books where id = '00000000-0000-4000-8000-000000002901'
            and search_vector @@ plainto_tsquery('simple', 'Writer')), 0,
  'T29.04 the old author name no longer matches');
select is((select count(*)::int from public.books where search_vector @@ plainto_tsquery('english', 'fox')), 1,
  'T29.05 (additional) another stemmed title word (fox, from Foxes)');
select pg_temp.as_owner();
update public.books set title = 'The Sleeping Owls' where id = '00000000-0000-4000-8000-000000002901';
select is((select count(*)::int from public.books where id = '00000000-0000-4000-8000-000000002901'
            and search_vector @@ plainto_tsquery('english', 'owl')), 1,
  'T29.06 (additional) a title change is searchable too');

select * from finish();
rollback;
