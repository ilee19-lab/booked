-- T23 · SDD §5.5 (D12b) · A has blocked D. Using D's id, A tries to read D's posts, shelves, interests and follows;
-- call get_profile_card('d'); follow D; comment on or like a known D post. D calls get_blocked_users(). A then unblocks D.
begin;
select plan(13);
\ir _fixtures/users_a_e.psql
\ir _fixtures/books_posts.psql
insert into public.shelf_entries (user_id, book_id, status) values (pg_temp.uid('d'), pg_temp.book(2), 'read');
insert into public.user_preferences (user_id, tag_id, is_manual)
select pg_temp.uid('d'), id, true from public.tags where slug = 'fx-e2';
insert into public.follows (follower_id, followee_id) values (pg_temp.uid('d'), pg_temp.uid('e'));

select pg_temp.as_user(pg_temp.uid('a'));
select is((select count(*)::int from public.posts where author_id = pg_temp.uid('d')), 0, 'T23.01 no D posts');
select is((select count(*)::int from public.shelf_entries where user_id = pg_temp.uid('d')), 0, 'T23.02 no D shelf rows');
select is((select count(*)::int from public.user_preferences where user_id = pg_temp.uid('d')), 0, 'T23.03 no D interests');
select is((select count(*)::int from public.follows where follower_id = pg_temp.uid('d') or followee_id = pg_temp.uid('d')), 0,
  'T23.04 no D follow rows');
select is((select count(*)::int from public.get_profile_card('fx_d')), 0, 'T23.05 no card for D');
select throws_ok($$insert into public.follows (followee_id) values ('00000000-0000-4000-8000-0000000000dd')$$,
  '42501', null, 'T23.06 A cannot follow D');
select throws_ok($$insert into public.comments (post_id, body) values ('00000000-0000-4000-8000-00000000f0dd', 'hi')$$,
  '42501', null, 'T23.07 A cannot comment on D''s known post');
select throws_ok($$insert into public.post_likes (post_id) values ('00000000-0000-4000-8000-00000000f0dd')$$,
  '42501', null, 'T23.08 A cannot like D''s known post');

select pg_temp.as_user(pg_temp.uid('d'));
select is_empty('select * from public.get_blocked_users()', 'T23.09 D''s blocked list does not include A');

select pg_temp.as_user(pg_temp.uid('a'));
delete from public.blocks where blocked_id = pg_temp.uid('d');
select is((select count(*)::int from public.posts where author_id = pg_temp.uid('d')), 1, 'T23.10 after unblocking, D''s post is visible');
select is((select count(*)::int from public.get_profile_card('fx_d')), 1, 'T23.11 after unblocking, D''s card returns');
select is((select count(*)::int from public.shelf_entries where user_id = pg_temp.uid('d')), 1, 'T23.12 after unblocking, D''s shelf is visible');
select lives_ok($$insert into public.follows (followee_id) values ('00000000-0000-4000-8000-0000000000dd')$$,
  'T23.13 after unblocking, A can follow D');
select pg_temp.as_owner();

select * from finish();
rollback;
