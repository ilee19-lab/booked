-- T33 · Usernames cannot be changed by clients (migration 11, decision I-6 / UX #11)
begin;
select plan(26);

insert into auth.users (id, email, raw_user_meta_data) values
  ('00000000-0000-0000-0000-0000000033a1', 't33a@example.test', '{"username":"owner_a","display_name":"Owner A","age_confirmed":"true"}'),
  ('00000000-0000-0000-0000-0000000033b2', 't33b@example.test', '{"username":"other_b","display_name":"Other B","age_confirmed":"true"}');

-- 1. Sign-up still assigns the username ---------------------------------------------------------
select is((select username::text from public.profiles where id = '00000000-0000-0000-0000-0000000033a1'), 'owner_a',
          'T33.01 sign-up (handle_new_user) assigns the username');
select throws_ok($$insert into auth.users (id, email, raw_user_meta_data) values
  ('00000000-0000-0000-0000-0000000033c3', 't33c@example.test', '{"username":"OWNER_A","display_name":"Dup","age_confirmed":"true"}')$$,
  '23514', null, 'T33.02 sign-up still enforces the username format rule');
select throws_ok($$insert into auth.users (id, email, raw_user_meta_data) values
  ('00000000-0000-0000-0000-0000000033d4', 't33d@example.test', '{"username":"owner_a","display_name":"Dup","age_confirmed":"true"}')$$,
  '23505', null, 'T33.03 sign-up still enforces username uniqueness');

-- 2. Privilege catalog -------------------------------------------------------------------------
select ok(not has_table_privilege('authenticated', 'public.profiles', 'UPDATE'), 'T33.04 no table-level UPDATE for authenticated');
select ok(not has_column_privilege('authenticated', 'public.profiles', 'username', 'UPDATE'), 'T33.05 authenticated cannot UPDATE username');
select ok(has_column_privilege('authenticated', 'public.profiles', 'display_name', 'UPDATE'), 'T33.06 display_name updatable');
select ok(has_column_privilege('authenticated', 'public.profiles', 'bio', 'UPDATE'), 'T33.07 bio updatable');
select ok(has_column_privilege('authenticated', 'public.profiles', 'avatar_path', 'UPDATE'), 'T33.08 avatar_path updatable');
select ok(has_column_privilege('authenticated', 'public.profiles', 'visibility', 'UPDATE'), 'T33.09 visibility updatable');
select is(
  (select array_agg(attname::text order by attname) from pg_attribute
    where attrelid = 'public.profiles'::regclass and attnum > 0 and not attisdropped
      and has_column_privilege('authenticated', 'public.profiles', attname, 'UPDATE')),
  array['avatar_path', 'bio', 'display_name', 'visibility'],
  'T33.10 exactly the four approved columns are updatable');
select ok(not has_any_column_privilege('anon', 'public.profiles', 'UPDATE'), 'T33.11 anon has no UPDATE on any column');
select ok(not has_column_privilege('public', 'public.profiles', 'username', 'UPDATE'), 'T33.11b PUBLIC cannot UPDATE username');
select ok(not exists (select 1 from pg_attribute a, aclexplode(a.attacl) x
                      where a.attrelid = 'public.profiles'::regclass and a.attname = 'username' and x.privilege_type = 'UPDATE'),
          'T33.11c no column-level UPDATE entry on username remains for any role');
select ok(not has_table_privilege('authenticated', 'public.profiles', 'INSERT'), 'T33.12 no client INSERT (no upsert path)');

-- 3. Behavior as the owner ------------------------------------------------------------------------
set local role authenticated;
select set_config('request.jwt.claims', '{"sub":"00000000-0000-0000-0000-0000000033a1","role":"authenticated"}', true);
select set_config('request.jwt.claim.sub', '00000000-0000-0000-0000-0000000033a1', true);

select throws_ok($$update public.profiles set username = 'new_name' where id = '00000000-0000-0000-0000-0000000033a1'$$,
  '42501', null, 'T33.13 owner cannot change own username directly');
select throws_ok($$update public.profiles set username = 'new_name', display_name = 'Mixed' where id = '00000000-0000-0000-0000-0000000033a1'$$,
  '42501', null, 'T33.14 mixing username with permitted fields is rejected as a whole');
select throws_ok($$insert into public.profiles (id, username, display_name, age_confirmed_at)
  values ('00000000-0000-0000-0000-0000000033a1', 'new_name', 'X', now())
  on conflict (id) do update set username = excluded.username$$,
  '42501', null, 'T33.15 upsert path cannot change the username');

select lives_ok($$update public.profiles set display_name = 'Owner A2', bio = 'Reads at night',
  avatar_path = '00000000-0000-0000-0000-0000000033a1/a.webp', visibility = 'private'
  where id = '00000000-0000-0000-0000-0000000033a1'$$, 'T33.16 owner can update all four permitted fields');
select is((select display_name from public.profiles where id = '00000000-0000-0000-0000-0000000033a1'), 'Owner A2', 'T33.17 display_name saved');
select is((select bio from public.profiles where id = '00000000-0000-0000-0000-0000000033a1'), 'Reads at night', 'T33.18 bio saved');
select is((select avatar_path from public.profiles where id = '00000000-0000-0000-0000-0000000033a1'), '00000000-0000-0000-0000-0000000033a1/a.webp', 'T33.19 avatar_path saved');
select is((select visibility::text from public.profiles where id = '00000000-0000-0000-0000-0000000033a1'), 'private', 'T33.20 visibility saved');
select throws_ok($$update public.profiles set display_name = '' where id = '00000000-0000-0000-0000-0000000033a1'$$,
  '23514', null, 'T33.21 permitted fields keep their CHECK limits');

-- Another user's row: RLS still applies to the permitted columns
update public.profiles set display_name = 'Hijacked' where id = '00000000-0000-0000-0000-0000000033b2';
reset role;
select is((select display_name from public.profiles where id = '00000000-0000-0000-0000-0000000033b2'), 'Other B',
          'T33.22 owner-only policy still blocks updates to other profiles');

-- 4. Other paths ----------------------------------------------------------------------------------
-- Changing auth metadata (what auth.updateUser does) must not touch profiles.username.
update auth.users set raw_user_meta_data = raw_user_meta_data || '{"username":"meta_change"}'
 where id = '00000000-0000-0000-0000-0000000033a1';
select is((select username::text from public.profiles where id = '00000000-0000-0000-0000-0000000033a1'), 'owner_a',
          'T33.23 auth metadata change does not change the profile username');
select is((select username::text from public.profiles where id = '00000000-0000-0000-0000-0000000033a1'), 'owner_a',
          'T33.24 username unchanged after every attempt');

select * from finish();
rollback;
