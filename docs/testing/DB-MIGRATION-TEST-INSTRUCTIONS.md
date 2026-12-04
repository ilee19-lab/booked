# Testing Migrations 10–12 on the Local Supabase Stack

Purpose: the final approval gate for M-1 (migration 10), M-2 (migration 11) and F-1 (migration 12). Run **locally only**. Do not run `supabase db push` or link a remote project for this.

## Prerequisites

- Docker Desktop (or another Docker engine) running
- Supabase CLI (`npm i -D supabase` in the project, or Homebrew `supabase/tap/supabase`)
- The repository with `supabase/migrations/` (12 files) and `supabase/tests/` (032–034)

If the project has no `supabase/config.toml` yet, run `supabase init` once (this happens in FND-2).

## Steps

```bash
# 1. Start the local stack (Postgres, Auth, Storage; pgTAP is available in the local database)
supabase start

# 2. Rebuild the local database from all migrations, in order (1–12)
supabase db reset

# 3. Run every pgTAP file in supabase/tests/
supabase test db
```

The test files call `plan()` and `finish()` themselves, run inside a transaction, and roll back, so they leave no data behind. If `supabase test db` reports that pgTAP is missing, enable it once in the local database: `create extension if not exists pgtap with schema extensions;`. Add that line as a test-setup step, not as a migration.

## Expected result

```
supabase/tests/032_username_availability.test.sql .... ok   (36 tests)
supabase/tests/033_username_immutable.test.sql ........ ok   (26 tests)
supabase/tests/034_citext_username_lookups.test.sql ... ok   (36 tests)
All tests successful.
```

Exact formatting depends on the CLI version. Any `not ok`, a planned/run count mismatch, or an error is a failure.

## Extra manual checks (copy into `psql` via `supabase db` URL from `supabase status`)

```sql
-- Effective profile privileges (expect: false, false, true, true, true, true)
select has_table_privilege('authenticated','public.profiles','UPDATE'),
       has_column_privilege('authenticated','public.profiles','username','UPDATE'),
       has_column_privilege('authenticated','public.profiles','display_name','UPDATE'),
       has_column_privilege('authenticated','public.profiles','bio','UPDATE'),
       has_column_privilege('authenticated','public.profiles','avatar_path','UPDATE'),
       has_column_privilege('authenticated','public.profiles','visibility','UPDATE');

-- Index condition for the citext lookup (expect "Index Cond ... OPERATOR(extensions.=)")
set search_path = ''; set enable_seqscan = off;
explain select 1 from public.profiles p where p.username operator(extensions.=) 'Reader_One'::extensions.citext;
```

## Things that may differ from the sandbox run (report them if they happen)

- **Real `auth.users` columns.** The tests insert `(id, email, raw_user_meta_data)`. If your Auth version requires more columns, the fixture inserts fail before any assertion runs.
- **JWT settings.** The tests set both `request.jwt.claims` and `request.jwt.claim.sub`, which covers current and older `auth.uid()` implementations.
- **Supabase default grants.** The sandbox stand-in imitated Supabase's permissive defaults. T32.10 (anon can execute exactly one function) is the test most likely to reveal a difference, e.g. a platform function in `public`.

## After the run

Send the full output. On a clean pass, the owner records final approval of migrations 10–12 in `docs/decisions/OPEN-DECISIONS.md`, and MIG-1 to MIG-3 move to done. Remote projects are migrated later, by the documented deployment process (spec 10), not by this step.
