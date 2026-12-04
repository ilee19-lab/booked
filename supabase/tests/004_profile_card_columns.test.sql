-- T4 · SDD §9.4 · A calls get_profile_card('b'): card columns only; the result type has no bio column.
begin;
select plan(6);
\ir _fixtures/users_a_e.psql
update public.profiles set bio = 'secret bio of B' where id = pg_temp.uid('b');

select is((select array_agg(n order by o)
             from pg_proc p, unnest(p.proargnames, p.proargmodes) with ordinality as a(n, m, o)
            where p.oid = 'public.get_profile_card(extensions.citext)'::regprocedure and m = 't'),
  array['user_id', 'username', 'display_name', 'avatar_path', 'is_private', 'follower_count', 'following_count',
        'viewer_follow_status', 'is_self'],
  'T4.01 the result type is exactly the nine card columns');
select ok(not exists (select 1 from pg_proc p, unnest(p.proargnames) n
                      where p.oid = 'public.get_profile_card(extensions.citext)'::regprocedure
                        and n in ('bio', 'visibility', 'age_confirmed_at', 'onboarding_completed_at', 'email')),
  'T4.02 no bio, visibility, age or onboarding column in the result type');

select pg_temp.as_user(pg_temp.uid('a'));
select is((select count(*)::int from public.get_profile_card('fx_b')), 1, 'T4.03 A gets exactly one card for private B');
select is((select is_private from public.get_profile_card('fx_b')), true, 'T4.04 the card says B is private');
select is((select follower_count from public.get_profile_card('fx_b')), 1::bigint, 'T4.05 counts are shown (C follows B)');
select is((select count(*)::int from public.profiles where id = pg_temp.uid('b')), 0,
  'T4.06 A still cannot read B''s full profile row (bio stays hidden)');
select pg_temp.as_owner();

select * from finish();
rollback;
