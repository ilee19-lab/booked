-- T20 · SDD §5.5 (D11, §6.4) · A uploads an avatar to B's folder, a file over 2 MB, and a PDF; B tries to add a book
-- to A's shelf: all rejected; A can save to Want to Read.
-- COVERAGE (owner condition 2): this file covers the DATABASE and STORAGE POLICY layer: folder ownership through the
-- storage.objects RLS policies, and the bucket's configured size and type limits. The real upload rejections (a file
-- over 2 MB, a PDF) are enforced by the Storage API service, not by SQL, and are tracked for the avatar-upload task.
begin;
select plan(11);
\ir _fixtures/users_a_e.psql
\ir _fixtures/books_posts.psql

-- Bucket configuration that the Storage API enforces on upload
select is((select file_size_limit from storage.buckets where id = 'avatars'), 2097152::bigint, 'T20.01 bucket limit is 2 MB');
select set_eq($$select unnest(allowed_mime_types) from storage.buckets where id = 'avatars'$$,
  array['image/jpeg', 'image/png', 'image/webp'], 'T20.02 bucket accepts only JPEG, PNG and WebP (no PDF)');

-- Folder ownership (RLS on storage.objects)
insert into storage.objects (bucket_id, name) values ('avatars', '00000000-0000-4000-8000-0000000000bb/b.webp');
select pg_temp.as_user(pg_temp.uid('a'));
select throws_ok($$insert into storage.objects (bucket_id, name) values ('avatars', '00000000-0000-4000-8000-0000000000bb/evil.webp')$$,
  '42501', null, 'T20.03 A cannot write into B''s avatar folder');
select lives_ok($$insert into storage.objects (bucket_id, name) values ('avatars', '00000000-0000-4000-8000-0000000000aa/a.webp')$$,
  'T20.04 control: A can write into A''s own folder');
update storage.objects set name = '00000000-0000-4000-8000-0000000000bb/replaced.webp'
 where name = '00000000-0000-4000-8000-0000000000bb/b.webp';
-- Supabase blocks raw SQL deletes unless the Storage API's own flag is set; set it as the API does, so the
-- avatars_delete_own policy is what decides.
select set_config('storage.allow_delete_query', 'true', true);
delete from storage.objects where name = '00000000-0000-4000-8000-0000000000bb/b.webp';
select pg_temp.as_owner();
select is((select count(*)::int from storage.objects where name = '00000000-0000-4000-8000-0000000000bb/b.webp'), 1,
  'T20.05 A could neither rename nor delete B''s avatar');

-- Shelves
select pg_temp.as_user(pg_temp.uid('b'));
select throws_ok($$insert into public.shelf_entries (user_id, book_id, status)
                   values ('00000000-0000-4000-8000-0000000000aa', '00000000-0000-4000-8000-0000000000b1', 'want_to_read')$$,
  '42501', null, 'T20.06 B cannot add a book to A''s shelf');
select pg_temp.as_owner();
insert into public.shelf_entries (user_id, book_id, status) values (pg_temp.uid('a'), pg_temp.book(2), 'read');
select pg_temp.as_user(pg_temp.uid('b'));
update public.shelf_entries set status = 'want_to_read' where user_id = pg_temp.uid('a');
select pg_temp.as_owner();
select is((select status::text from public.shelf_entries where user_id = pg_temp.uid('a') and book_id = pg_temp.book(2)), 'read',
  'T20.07 (additional) B cannot change A''s shelf either');
select pg_temp.as_user(pg_temp.uid('a'));
select lives_ok($$insert into public.shelf_entries (book_id, status) values ('00000000-0000-4000-8000-0000000000b1', 'want_to_read')$$,
  'T20.08 A can save a book to Want to Read');
select is((select user_id from public.shelf_entries where book_id = pg_temp.book(1) and status = 'want_to_read'), pg_temp.uid('a'),
  'T20.09 the entry belongs to A');
select pg_temp.as_owner();

select skip('DEFERRED to the avatar-upload task: a real upload over 2 MB is rejected by the Storage API (owner condition 2)', 1);
select skip('DEFERRED to the avatar-upload task: a real PDF upload is rejected by the Storage API (owner condition 2)', 1);

select * from finish();
rollback;
