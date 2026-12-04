-- T27 · SDD §12.8 (R5) · A updates onboarding_completed_at, created_at, updated_at and age_confirmed_at, then display_name.
-- All four rejected; display_name succeeds and updated_at changes through the trigger.
begin;
select plan(7);
\ir _fixtures/users_a_e.psql
-- Backdate A's updated_at so a trigger-set now() is observable inside this single transaction.
alter table public.profiles disable trigger profiles_set_updated_at;
update public.profiles set updated_at = '2000-01-01' where id = pg_temp.uid('a');
alter table public.profiles enable trigger profiles_set_updated_at;

select pg_temp.as_user(pg_temp.uid('a'));
select throws_ok('update public.profiles set onboarding_completed_at = now() where id = auth.uid()', '42501', null,
  'T27.01 onboarding_completed_at is rejected');
select throws_ok($$update public.profiles set created_at = '1990-01-01' where id = auth.uid()$$, '42501', null,
  'T27.02 created_at is rejected');
select throws_ok($$update public.profiles set updated_at = '1990-01-01' where id = auth.uid()$$, '42501', null,
  'T27.03 updated_at is rejected');
select throws_ok($$update public.profiles set age_confirmed_at = '1990-01-01' where id = auth.uid()$$, '42501', null,
  'T27.04 age_confirmed_at is rejected');
select lives_ok($$update public.profiles set display_name = 'Reader A renamed' where id = auth.uid()$$,
  'T27.05 display_name succeeds');
select is((select display_name from public.profiles where id = auth.uid()), 'Reader A renamed', 'T27.06 display_name saved');
select ok((select updated_at > '2000-01-01' from public.profiles where id = auth.uid()),
  'T27.07 updated_at changed through the trigger');
select pg_temp.as_owner();

select * from finish();
rollback;
