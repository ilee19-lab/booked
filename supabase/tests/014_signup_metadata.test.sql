-- T14 · SDD §9.4 (D15) · Sign-up with extra metadata (visibility, id) or without the age confirmation:
-- extra keys ignored; sign-up without the age confirmation fails.
-- Sign-up is simulated as GoTrue performs it: an insert into auth.users that fires private.handle_new_user.
begin;
select plan(7);

select lives_ok($$insert into auth.users (id, email, raw_user_meta_data) values
  ('00000000-0000-4000-8000-000000001401', 't14a@example.test',
   '{"username":"t14_extra","display_name":"Extra","age_confirmed":"true","visibility":"private",
     "id":"00000000-0000-4000-8000-0000000014ff","onboarding_completed_at":"2020-01-01T00:00:00Z","bio":"injected"}')$$,
  'T14.01 sign-up with extra metadata keys succeeds');
select is((select id from public.profiles where username = 't14_extra'), '00000000-0000-4000-8000-000000001401'::uuid,
  'T14.02 the profile id is the auth user id, not the metadata id');
select is((select visibility::text from public.profiles where username = 't14_extra'), 'public',
  'T14.03 the metadata visibility key is ignored (default public)');
select ok((select onboarding_completed_at is null and bio is null from public.profiles where username = 't14_extra'),
  'T14.04 other injected keys (onboarding_completed_at, bio) are ignored');

select throws_ok($$insert into auth.users (id, email, raw_user_meta_data) values
  ('00000000-0000-4000-8000-000000001402', 't14b@example.test', '{"username":"t14_noage","display_name":"No age"}')$$,
  '23514', 'Sign-up requires confirming you are 13 or older', 'T14.05 sign-up without the age confirmation fails');
select throws_ok($$insert into auth.users (id, email, raw_user_meta_data) values
  ('00000000-0000-4000-8000-000000001403', 't14c@example.test',
   '{"username":"t14_false","display_name":"False","age_confirmed":"false"}')$$,
  '23514', null, 'T14.06 age_confirmed other than "true" fails');
select is((select count(*)::int from auth.users where email in ('t14b@example.test', 't14c@example.test')), 0,
  'T14.07 no auth user is left behind by a failed sign-up');

select * from finish();
rollback;
