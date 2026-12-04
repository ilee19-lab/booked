-- T13 · SDD §9.4 · A inserts a follow of B with status accepted; A then updates it to accepted; D tries to follow A.
-- Expected: stored as pending; update denied; D's follow rejected.
begin;
select plan(7);
\ir _fixtures/users_a_e.psql

select pg_temp.as_user(pg_temp.uid('a'));
-- Clients have no INSERT privilege on follows.status, so naming it is refused outright.
select throws_ok($$insert into public.follows (followee_id, status) values ('00000000-0000-4000-8000-0000000000bb', 'accepted')$$,
  '42501', null, 'T13.01 A cannot choose the status when following B');
select lives_ok($$insert into public.follows (followee_id) values ('00000000-0000-4000-8000-0000000000bb')$$,
  'T13.02 A requests to follow B');
select is((select status::text from public.follows where follower_id = auth.uid() and followee_id = pg_temp.uid('b')),
  'pending', 'T13.03 the follow of private B is stored as pending');
-- The follower is not the followee: the follows_accept policy matches no row, so nothing changes.
update public.follows set status = 'accepted' where follower_id = auth.uid() and followee_id = pg_temp.uid('b');
select is((select status::text from public.follows where follower_id = auth.uid() and followee_id = pg_temp.uid('b')),
  'pending', 'T13.04 A''s update to accepted is denied (still pending)');

select pg_temp.as_user(pg_temp.uid('d'));
select throws_ok($$insert into public.follows (followee_id) values ('00000000-0000-4000-8000-0000000000aa')$$,
  '42501', 'Cannot follow this account', 'T13.05 D (blocked by A) cannot follow A');

-- Control: the followee can accept.
select pg_temp.as_user(pg_temp.uid('b'));
update public.follows set status = 'accepted' where follower_id = pg_temp.uid('a') and followee_id = auth.uid();
select is((select status::text from public.follows where follower_id = pg_temp.uid('a') and followee_id = auth.uid()),
  'accepted', 'T13.06 control: B (the followee) can accept');
select pg_temp.as_owner();
select ok((select responded_at is not null from public.follows where follower_id = pg_temp.uid('a') and followee_id = pg_temp.uid('b')),
  'T13.07 responded_at is stamped on acceptance');

select * from finish();
rollback;
