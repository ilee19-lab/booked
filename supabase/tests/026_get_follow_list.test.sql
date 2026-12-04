-- T26 · SDD §12.8 (R2, R2b) · get_follow_list: E reads B's followers; C reads them; E and C read A's followers, which
-- include B; A and D read each other's lists; E asks for A's requests; E selects directly from follows.
begin;
select plan(12);
\ir _fixtures/users_a_e.psql
-- B follows A and C follows A (A is public, so accepted); D and A follow E; E requests to follow private B.
insert into public.follows (follower_id, followee_id) values
  (pg_temp.uid('b'), pg_temp.uid('a')), (pg_temp.uid('c'), pg_temp.uid('a')),
  (pg_temp.uid('d'), pg_temp.uid('e')), (pg_temp.uid('a'), pg_temp.uid('e')),
  (pg_temp.uid('e'), pg_temp.uid('b'));

select is((select array_agg(n order by o) from pg_proc p, unnest(p.proargnames, p.proargmodes) with ordinality a(n, m, o)
            where p.oid = 'public.get_follow_list(extensions.citext,text,extensions.citext,integer)'::regprocedure and m = 't'),
  array['username', 'display_name', 'avatar_path'], 'T26.01 entries have exactly three fields');

select pg_temp.as_user(pg_temp.uid('e'));
select is_empty($$select * from public.get_follow_list('fx_b', 'followers')$$, 'T26.02 E gets nothing for private B''s followers');
select set_eq($$select username::text from public.get_follow_list('fx_a', 'followers')$$, array['fx_c'],
  'T26.03 E reads A''s followers: B is hidden (private, E is not B''s follower), C is shown');
select is_empty($$select * from public.get_follow_list('fx_a', 'requests')$$, 'T26.04 E''s request for A''s requests returns nothing');
select set_eq('select follower_id, followee_id from public.follows',
  $$values ('00000000-0000-4000-8000-0000000000dd'::uuid, '00000000-0000-4000-8000-0000000000ee'::uuid),
           ('00000000-0000-4000-8000-0000000000aa'::uuid, '00000000-0000-4000-8000-0000000000ee'::uuid),
           ('00000000-0000-4000-8000-0000000000ee'::uuid, '00000000-0000-4000-8000-0000000000bb'::uuid)$$,
  'T26.05 a direct SELECT on follows returns only rows involving E');

select pg_temp.as_user(pg_temp.uid('c'));
select set_eq($$select username::text from public.get_follow_list('fx_b', 'followers')$$, array['fx_c'],
  'T26.06 C (B''s accepted follower) reads B''s followers');
select set_eq($$select username::text from public.get_follow_list('fx_a', 'followers')$$, array['fx_b', 'fx_c'],
  'T26.07 C reads A''s followers and sees B (R2b default)');

select pg_temp.as_user(pg_temp.uid('a'));
select is_empty($$select * from public.get_follow_list('fx_d', 'following')$$, 'T26.08 A cannot read D''s lists');
select ok(not exists (select 1 from public.get_follow_list('fx_e', 'followers') where username = 'fx_d'),
  'T26.09 D is excluded from A''s view of E''s followers');
select pg_temp.as_user(pg_temp.uid('d'));
select is_empty($$select * from public.get_follow_list('fx_a', 'followers')$$, 'T26.10 D cannot read A''s lists');
select ok(not exists (select 1 from public.get_follow_list('fx_e', 'followers') where username = 'fx_a'),
  'T26.11 A is excluded from D''s view of E''s followers');
select pg_temp.as_user(pg_temp.uid('b'));
select set_eq($$select username::text from public.get_follow_list('fx_b', 'requests')$$, array['fx_e'],
  'T26.12 control: the owner B does see E''s pending request');
select pg_temp.as_owner();

select * from finish();
rollback;
