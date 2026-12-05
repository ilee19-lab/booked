# AI Prompt and Iteration Log

Purpose: record how AI assistance was used, what was accepted or rejected, and why. Supports the HCI course's process documentation and makes decisions auditable.

## How to log

One entry per significant AI interaction (a plan, a generated file, a review). Keep prompts short or link to them. Never paste secrets or personal data.

## Entry template

```
### <YYYY-MM-DD> · <task ID> · <short title>
- Tool / model:
- Goal:
- Prompt (summary or link):
- Output (files or summary):
- Accepted / changed / rejected, and why:
- Checks run (tests, review):
- Decisions raised (I-numbers):
- Time spent:
```

## Entries

### 2026-12-03 · Planning · Implementation specification package
- Tool / model: Claude (Opus 5.5)
- Goal: Turn SDD v1.5, the UX spec, and the Lovable plan into implementation specs without changing rules.
- Output: `docs/specs/00–10`, SOURCES-REVIEW, OPEN-DECISIONS, RTM, TEST-PLAN, SECURITY, ARCHITECTURE, WORKFLOW, CLAUDE.md; UX spec v1.2 inline status tags.
- Accepted / changed / rejected: pending owner review.
- Checks run: cross-checked against the 9 migrations (function signatures, grants, constraints) and SDD §3, §6, §7.
- Decisions raised: I-1, I-2, I-3, I-4, I-5, I-6, I-7, I-8, I-9, I-10, I-11, I-12, I-13, I-14, I-15.

### 2026-12-03 · Planning · Owner rulings on the eight P0-blocking issues
- Tool / model: Claude (Opus 5.5)
- Goal: Record owner decisions I-1, I-2, I-6, I-8, I-9, I-11, I-12, I-14, I-15 across the decisions register, specs, RTM, UX spec, and supporting docs, without changing approved rules beyond the rulings.
- Output: OPEN-DECISIONS §1 records; specs 01–06, 08–10 and the sequence updated; RTM §5 (FR-006 ambiguity); SOURCES-REVIEW statuses; UX spec v1.3; SECURITY, ARCHITECTURE, TEST-PLAN updated.
- Verification: confirmed in `20261203220008_rls_and_grants.sql` (line 33) that `authenticated` may update `profiles.username`; flagged as migration M-2 per the I-6 ruling.
- Accepted / changed / rejected: pending owner review. M-1 and M-2 specified, not generated.
- Decisions raised: M-1 contract review; M-2 approval; I-1 recorded as an explicit exception to D17; SDD documentation update.

### 2026-12-03 · MIG-1, MIG-2 · Username availability function and username immutability
- Tool / model: Claude (Opus 5.5)
- Goal: Generate migrations 10 and 11 under the owner's conditions, with tests T32 and T33.
- Output: `supabase/migrations/20261203220010_username_availability.sql`, `20261203220011_username_immutable.sql`; `supabase/tests/032_*.test.sql`, `033_*.test.sql`; SECURITY.md §5; SDD-AMENDMENT-M1-M2.md.
- Checks run: fresh PostgreSQL 16.15 with the Supabase stand-in; migrations 1–9 applied unchanged; confirmed the pre-M-2 bypass (owner changed own username); applied 10–11; T32 31/31 and T33 24/24 pass using a pgTAP stand-in; rollback statements executed in a rolled-back transaction.
- Choices: input normalization trims whitespace only (uppercase reported unavailable, not lowercased); DEFINER owner is the migration role (dedicated role rejected, see SECURITY.md §5.3).
- Accepted / changed / rejected: pending owner review.

### 2026-12-03 · MIG-1, MIG-2 · Revision after owner review (22:53 ET)
- Findings: (1) under `search_path = ''`, a bare `=` on citext resolved to text = text; M-1 now uses `OPERATOR(extensions.=)` (index-only scan confirmed). Same latent issue in migration 7 recorded as F-1, not changed. (2) M-1 trimmed input but sign-up does not; trimming removed so both accept exactly the same strings. (3) Migration 8 granted column-level UPDATE(username); M-2 now also revokes it explicitly.
- Verified effective privileges with has_table_privilege / has_column_privilege and attacl before and after; raw SQL behavior checks; T32 36/36, T33 26/26 on the pgTAP stand-in.
- Not done: real pgTAP / `supabase test db` (no network, no pgTAP, no Supabase CLI, no Docker daemon in the sandbox). Nothing applied to any remote project.

### 2026-12-03 · MIG-3 · F-1 citext username lookups (migration 12)
- Owner decision: fix F-1 by a new migration; do not edit migration 7.
- Output: `supabase/migrations/20261203220012_citext_username_lookups.sql` (generated programmatically from migration 7's text; diff = 4 predicates); `supabase/tests/034_citext_username_lookups.test.sql`; DB-MIGRATION-TEST-INSTRUCTIONS.md; SECURITY, OPEN-DECISIONS, TEST-PLAN, RTM, sequence updated.
- Checks: function properties (DEFINER, STABLE, search_path, owner, ACL, result) identical before and after; EXPLAIN shows an index condition for the new predicate and only a filter for the old; T32 36, T33 26, T34 36 all pass on the stand-in. First draft of the index test passed for the wrong reason (a full index scan with a filter also names the index); tightened to require an "Index Cond".
- Status: migrations 10–12 pending real `supabase test db`. Nothing applied remotely. FND and AUTH-1 cleared by the owner to proceed independently; not started in this session.

### 2026-12-04 · FND-1 · Project scaffold and tooling
- Tool / model: Claude Code (Opus 5.5), desktop app, owner's Windows machine
- Goal: Scaffold Next.js + TypeScript + Tailwind with lint, format, Vitest, Playwright and axe, per the owner-approved FND-1 plan (LOOP: Look and Orient reviewed before Operate).
- Owner approvals used: plan and decisions A (local CI file), B (static check now), C (record PRD follow-up in SOURCES-REVIEW C-10 and add `docs/sources/` to the docs map), D (Playwright browser download); local `git init` and branch `fnd-1-scaffold`, no commits; Vercel deferred.
- Output: package.json/lock (Next 16.5.0, React 19.3.1, TypeScript 5.9.3 pinned below 7.0 because typescript-eslint supports < 6.1); next.config.ts, tsconfig.json, postcss.config.mjs, eslint.config.mjs, .prettierrc.json/.prettierignore, .gitignore, .gitattributes (LF), .nvmrc (24); src/app layout/page/globals.css placeholder; vitest.config.mts and tests/unit; playwright.config.ts (3 engines x 3 widths) and tests/e2e/smoke.spec.ts with axe; scripts/check-forbidden.mjs; .github/workflows/ci.yml (local only); README.md; byte-identical copies in docs/sources/ (SHA-256 verified).
- Accepted / changed / rejected: create-next-app 16.5.0 was generated in a temp folder, and only reviewed parts copied. Rejected from the template: `cacheComponents` and `partialPrefetching` (rendering-model choices not in any spec), Geist Google fonts (visual decisions belong to FND-5 tokens), demo SVGs, generated README and AGENTS.md. Turned off Next's AGENTS.md generator (`agentRules: false`, `experimental.agentUpgrade: false`) so CLAUDE.md stays the only AI instruction file. Kept `@tailwindcss/postcss` as approved instead of the template's turbopack loader. Dropped `vite-tsconfig-paths` (deprecated dependency) for a one-line alias.
- Checks run: `npm run verify` green (typecheck, lint, format:check, 6 unit tests, check:forbidden, build); planted `getSession()` probe made check:forbidden exit 1, then removed; `npm run e2e` 6/9 pass (Chromium and WebKit at 375/768/1440, zero serious or critical axe issues); dev server renders the placeholder; no AGENTS.md created; `npm audit` 0 vulnerabilities; SHA-256 of all 41 pre-existing files unchanged except the approved doc edits.
- Not done / issues: Firefox (Playwright build 159.0) fails to start on this machine with a Windows side-by-side error for `mozglue` (Windows 11 build 26300), also after a forced reinstall; recorded as an environment issue. CI not run (no remote). Vercel deferred. Playwright browsers took 1.3 GB, above the 400–600 MB estimate.
- Decisions raised: Next.js 16 renames `middleware.ts` to `proxy.ts` (docs say `src/middleware.ts`), to decide at FND-4.

### 2026-12-04 · FND-2 · Local Supabase stack, migrations 1–12, real pgTAP run, generated types
- Tool / model: Claude Code (Opus 5.5), owner's Windows machine; Supabase CLI 3.5.0, Docker Desktop 29.10.1
- Goal: Local stack with the approved migrations unchanged; resolve the 9-vs-12 wording (spec 01 / sequence say 9; §1a owner direction applies all migrations locally); generate types.
- Owner approvals used: decisions 1–4 (validate 1–9 then run 1–12; disable realtime, Edge Functions, analytics; run T32–T34; image download) and the owner's revised sequence (init → start → reset to 9 → reset to 12 → tests → types). Local target confirmed before each reset (no project-ref, no access token, DB 127.0.0.1:54322, CLI reported `target: local`).
- Output: `supabase/config.jsonc` (CLI 3.x writes .jsonc, not the config.toml named in docs) with three services disabled; `supabase/.gitignore` (from init); `src/lib/database.types.ts` (generated, excluded from lint/format); npm scripts db:start/stop/status/reset/test/types; README database section; RTM §6 row.
- Results: first `supabase start` applied 12/12 migrations, no errors. At version 9: 16 tables, RLS on 16/16, 12 SQL functions + 7 trigger functions, 8 enums, avatars bucket + 3 policies, anon executes no function, `authenticated` can still UPDATE `profiles.username` (the pre-M-2 gap, as expected). At version 12: `is_username_available` added and is the only anon-executable function; username UPDATE revoked (f, f, t, t, t, t); citext lookup uses `Index Cond … OPERATOR(extensions.=)`; state identical to first start. `supabase test db`: T32 36/36, T33 26/26, T34 36/36 (98 total) on Postgres 17.12, versus the earlier PG 16.15 stand-in; no rows or pgTAP extension left behind. Types: 16 tables, 10 public functions, 8 enums; `npm run verify` green.
- Not done / notes: no seed.sql yet (FND-6; reset prints a warning). Images 5.4 GB plus pg_prove. The CLI repeatedly suggests an "experimental local stack" and tells coding agents to offer it; not adopted (owner not asked to change; stability preferred). Generated types are unformatted by the CLI; left as generated. Email confirmations are off by default locally (affects F1 email verification, AUTH-1/2 decision).
- Decisions raised: owner final approval of migrations 10–12 (evidence above); docs still say "9 migrations" and "config.toml" (not edited).
- Outcome: owner approved FND-2 and gave final approval of migrations 10–12 (4 Dec 2026); recorded in OPEN-DECISIONS §1 (I-1, I-6) and §7.

### 2026-12-04 · First vertical slice · FND-4, FND-5, FND-6, AUTH-1–4, QUIZ-1, DISC-1
- Tool / model: Claude Code (Opus 5.5), owner's Windows machine; local Supabase only.
- Goal: sign-up → email verification → log in → O1 → O2 → O3 → D1, through Checkpoints A–C without stopping (owner authorization, 4 Dec 2026). Branch `fnd-4-supabase-clients` from `bd70be7`; nothing committed.
- Owner decisions used: `proxy.ts` instead of `middleware.ts`; local email confirmations on (Mailpit); Claude writes DRAFT seed content; avatar upload deferred (5b); reviews batched into 3 checkpoints; deferrals listed in RTM §7.
- Output: Supabase clients (`src/lib/supabase/*`), `src/proxy.ts`, `src/lib/routing.ts`, zod schemas (`src/lib/validation`), error mapping (`src/lib/errors.ts`); tokens and UI kit (`globals.css`, `src/components/ui/*`, `PlaceholderCover`); G1, G2, G3, O1, O2, O3, D1 pages; server actions `signUp`, `logIn`, `logOut`, `updateProfile`, `submitQuiz`, `refreshRecommendations`; `supabase/seed.sql` (DRAFT: 30 tags, 10 questions, 53 options, 32 books); `supabase/config.jsonc` (site_url, redirect URLs, confirmations on); `.env.example`; unit/component tests (routing, validation, errors, username field, quiz logic, discovery format); `tests/e2e/slice.spec.ts`.
- Checks run: `npm run verify` green (typecheck, lint, format, 60/60 unit, check:forbidden, build); Playwright 30/30 on Chromium and WebKit at 375/768/1440, twice, with zero serious/critical axe issues on G1, G2, G3, O1, O2, O3, D1; `supabase test db` 98/98 still passing. Probed local GoTrue: a duplicate username and a missing 13+ flag both return HTTP 500 "Database error saving new user" with no code, so the mapping to "Username taken" relies on the client and server both enforcing 13+ first.
- Accepted / changed / rejected: lint rule `react-hooks/set-state-in-effect` flagged the first username-field version; rewritten to derive the state from the last server answer. WebKit e2e failures traced to clicks before React hydrated the form; the tests now wait for hydration, and all forms use `method="post"` so a pre-hydration submit can never put the password in the URL. The verify link arrives at `/login?code=…&verified=1` (Supabase PKCE); the code is unused, the account is verified either way.
- Not done / issues: items in RTM §7. Firefox still cannot start on this machine. Seed loaded additively with psql (no reset); a future `db:reset` will load it automatically.
- Status: pending owner review; commit proposed, not made.

### 2026-12-04 · FND-3 · pgTAP security suite T1–T30
- Tool / model: Claude Code (Opus 5.5), owner's Windows machine; local Supabase only (Postgres 17.12, CLI 3.5.0).
- Goal: port SDD T1–T30 (§9.4, §5.5, §12.8) to pgTAP and add them to CI (spec 01 §11–12, SDD §17.2). Branch `fnd-3-pgtap-suite` from `21f0621`; nothing committed.
- Owner decisions used: plan and recommendations 1–6 with conditions: T30 deferred to catalog import (no merge procedure); T20 separates policy coverage from upload validation; T3/T16 separate database permissions from OPS-1 API checks; T29 local only; official `supabase/setup-cli` pinned to CLI 3.5.0; A–E as transactional fixtures only.
- Output: `supabase/tests/001–030_*.test.sql` (one file per T-number); shared fixtures `supabase/tests/_fixtures/{users_a_e,quiz_basic,books_posts}.psql` included with `\ir` (they are not run as tests); CI `database` job; RTM §6 row, §7 deferrals, §8 per-T table; README.
- Checks run: `supabase test db` 286 assertions, 0 failing (188 new: 185 pass, 3 skipped as deferred; T32–T34 98 unchanged), twice in a row and with single files alone; no fixture rows or pgTAP extension left behind; `npm run verify` green. Mutation check: five planted regressions (anon SELECT on posts, EXECUTE on a trigger function, search_path removed from get_profile_card, an open follows_accept policy, an open post_likes policy), each applied inside a rolled-back transaction, each made its test fail; the unmodified control passed; database confirmed unchanged afterwards.
- Accepted / changed / rejected: fixed my own test bugs, none in migrations: type names in catalog checks depended on search_path (switched to OIDs and names); a planner evaluated has_table_privilege on non-public tables (switched to pg_class OIDs); client inserts must not name `posts.id` (no column grant, correct); the local DB holds other users' recommendations (control narrowed to A–E); Supabase blocks raw SQL deletes on storage tables unless the Storage API flag is set (set in-transaction so the RLS policy decides); a regex matched `author_username` (narrowed); removed an always-true marker assertion.
- Findings: no migration or security defect found. Notes: T13's follower update is filtered by RLS (no error, nothing changes); the CI `e2e` job will fail on `tests/e2e/slice.spec.ts`, which needs a running Supabase stack (pre-existing since the slice commit, outside FND-3; raised for decision).
- Not done: T30 (deferred), T20 uploads, T3/T16 API checks, hosted re-run; CI not executed (no remote).
- Status: pending owner review; commit proposed, not made.

### 2026-12-04 · DISC-2–DISC-5 · Catalog browse, book detail, reviews, Save to Want to Read
- Tool / model: Claude Code (Opus 5.5), owner's Windows machine; local Supabase only.
- Goal: F2 (D1 → D2 → Save → back to D1). Branch `disc-2-5-book-detail` from `main`; nothing committed. Owner chose this before the password reset, which stays an outstanding P0 item (RTM §7).
- Owner decisions used: (1) no Write review / Post update buttons until POST-2/3; (2) two-decimal ratings everywhere; (3) keyset Next / Previous, 24 per page, title A–Z with id tiebreak, position in the URL; (4) P1 read-back waits for PROF-1, a D2 reload proves the save meanwhile; (5) e2e review data created through the normal API, each reader posting their own review under RLS, no service key.
- Output: `BookCard`, `MainNavLink`; browse cursor (`src/features/discovery/cursor.ts`) and `getCatalogPage`; D2 route `src/app/(app)/books/[id]/` (page, not-found, loading, error); `src/features/books/` (query, `shelfState`, `saveToWantToRead`, `SaveButton`); zod `bookIdSchema`, `browseCursorSchema`; `/books` added to protected routes; tests `browse-cursor`, `save-button`, extended `discovery-format` and `routing`; `tests/e2e/discover.spec.ts` with helper `tests/e2e/support/readers.ts`.
- Accepted / changed / rejected: the first D2 version failed on every book: posts link to profiles twice (author, and through likes), so the embed now names `posts_author_id_fkey`. The e2e caught that Back after Save lost the D1 scroll position: `revalidatePath` in the Save action cleared the browser's page cache, so it was removed (D2 shows the new state itself and is rendered fresh on each visit; recommendations only change on Refresh). Keyset paging uses two plain filters instead of a hand-built `or=` string, so titles with commas or quotes need no escaping. The e2e uses 10 Auth sign-ups/sign-ins per desktop project (local limit 30 per 5 minutes per IP), gives each engine its own book, and deletes its reviews afterwards.
- Checks run: see the DISC rows in RTM §6 and the task report.
- Not done: P1 read-back (PROF-1); items in RTM §7.
- Status: pending owner review; commit proposed, not made.

### 2026-12-04 · Milestone D · PROF-1 My profile and demo readiness
- Tool / model: Claude Code (Opus 5.5), owner's Windows machine; local Supabase only.
- Goal: close F1/F2 ("the saved book appears on P1") and make the slice demonstrable. Branch `milestone-d-prof-1` from `main`; nothing committed. First milestone under the owner's milestone-based approvals (4 Dec 2026); password reset stays deferred until the slice is complete.
- Output: `/profile` (P1 page, loading, error), `getMyProfilePage` (own RLS reads plus `get_profile_card` for counts), `src/features/profiles/format.ts`; Profile link in the header; `/profile` protected; tests `profile-format`, `routing`, F2 P1 read-back and empty-P1 checks in `tests/e2e/discover.spec.ts`; README demo script.
- Accepted / changed / rejected: Edit profile and Settings omitted from P1 until P2 / S1 exist (same no-dead-ends rule as D2). Manual walkthrough at 320, 375 and 1440 px found that "Log out" wrapped onto two lines on phones once Profile joined the header; spacing tightened on small screens (no horizontal overflow at 320 px).
- Checks run: see the PROF-1 row in RTM §6 and the milestone report.
- Status: pending owner review; commit proposed, not made.

### 2026-12-04 · Fresh-database rehearsal, POST-2 reviews, FEED-1 home feed
- Tool / model: Claude Code (Opus 5.5), owner's Windows machine; local Supabase only.
- Goal: verify the journey on a clean install, then use the time left before the Saturday deadline for the two most valuable deferred features (owner-approved plan: Reviews from D2 first, the feed second, Reading updates stays future work). Branch `saturday-reviews-feed` from `milestone-d-prof-1`; nothing committed.
- Rehearsal: owner approved `supabase db reset`; target confirmed local (127.0.0.1:54322, no linked project). Migrations 1–12 and seed applied cleanly; pgTAP 286/0, verify green, Chromium and WebKit e2e green. No fixes needed.
- Output: H2 `/books/[id]/review` (ReviewForm, `publishReview`, `getReviewTarget`, `reviewSchema`), "Write a review" and "Review published" on D2; H1 `/home` (FeedCard, FeedList with Load more, `getFeedPage`, `loadMoreFeed`, `feedCursorSchema`), Home link; returning readers now land on `/home` (UX G3) while the quiz still ends on D1 (F1); tests `review-form`, `feed`, extended e2e.
- Accepted / changed / rejected: the star radios are visually hidden, so the e2e clicks the visible star like a user does (Playwright cannot click the hidden input). A manual review on Dune broke an e2e assumption that the book had no other reviews; the check now looks only at the test reader's own review. With four header items the header overflowed at 320 px; the links now wrap to a second row. The Post action and book picker were left out to fit the time (reviews are written from D2).
- Checks run: see the POST-2 and FEED-1 rows in RTM §6 and the report.
- Status: pending owner review; commit proposed, not made.

### 2026-12-04 · Final testing (Sunday plan) · Full re-run and AI process summary
- Tool / model: Claude Code (Opus 5.5), owner's Windows machine; local Supabase only.
- Goal: Sunday plan (owner): final testing, fix remaining issues, document the AI development process. On `main` at `b2f4e66`; no code changes.
- Output: `docs/ai-log/AI-PROCESS-SUMMARY.md` (new: process, owner decisions, bugs caught, limitations, final evidence, deferred scope); RTM §6 "Final test run" row; one outdated RTM §7 note marked resolved (returning readers now land on `/home`).
- Checks run: `npm run verify` green (87/87 unit and component tests, forbidden-pattern scan 66 files, build); `npm run db:test` 286 assertions, 0 failing; Playwright + axe on Chromium (20 passed, 4 skipped by design) and WebKit (20 passed, 4 skipped by design); leftover test posts after the run: 0.
- Not done: Firefox (environment), CI (no remote), hosted Supabase (not approved); owner walkthrough remains the final acceptance step.
- Status: pending owner review; commit proposed, not made.

### 2026-12-04 · Publication · Public GitHub repository and first CI run
- Tool / model: Claude Code (Opus 5.5), owner's Windows machine.
- Goal: publish the complete project as a public GitHub repository for submission (owner request); no deployment.
- Owner decisions used: owner created the empty public repository `ilee19-lab/booked` on github.com; keep the commit author email and `screenshots/03-email-verified.png` as they are; push `main` only.
- Pre-upload audit: no secrets, keys or `.env.local` in any commit or working file; `.gitignore` covers env files, dependencies and build output; `.env.example` holds only placeholders; 68 README links resolve. Fixed two README tables that would not have rendered on GitHub (a missing column separator and a row split across lines), formatting only; committed with the README, screenshots and personas document (`f33f2ab`, `d82d17e`).
- Output: `origin` = https://github.com/ilee19-lab/booked; `main` pushed at `d82d17e` (198 files); repository confirmed public; README renders with all tables and 7 embedded screenshots.
- Checks run: first GitHub Actions run on `d82d17e` passed all three jobs (verify; pgTAP database security tests; Playwright + axe on Chromium with Supabase started in CI): https://github.com/ilee19-lab/booked/actions/runs/47439872717. README, RTM and AI-PROCESS-SUMMARY updated to replace "CI never ran"; earlier log entries left as written.
- Not done: Firefox (environment), nightly browser matrix, hosted Supabase (not approved), deployment (not requested).

### 2026-12-04 · COVERS-A · Real covers for the seed books (D10 narrowed)
- Tool / model: Claude Code (Opus 5.5), owner's Windows machine; local Supabase only.
- Goal: show real book covers ("option A"). Owner approved recommendations A–D: (A) narrow D10 to the 32 hand-checked seed books, future imports stay conditional; (B) migration 13 with `ol_work_id`, `cover_id`, `cover_edition_key`, no `page_count_median`; (C) Next.js image handling, verifying the archive.org redirect first; (D) apply to the existing local database without a reset. Branch `covers-option-a` from `main` at `5664618`; `main` unchanged; nothing committed.
- Output: migration `20261204220013_book_covers.sql` and pgTAP `035_book_covers.test.sql` (T35); cover block in `supabase/seed.sql`; regenerated `database.types.ts`; `next.config.ts` image settings (only `https://covers.openlibrary.org/b/id/**`, 30-day cache); `src/components/books/cover.ts` and `BookCover.tsx`; `cover_id` added to the D1, D2 and P1 queries; tests `book-cover` and F2 e2e cover checks; `docs/testing/D10-SEED-COVER-CHECK.md`; OPEN-DECISIONS §6a, ARCHITECTURE, SECURITY, RTM and README updated.
- Accepted / changed / rejected: the automatic Open Library match for Frankenstein was a 2017 record and was corrected by hand to the main work; two books have work-level covers, so no edition key. A first idea of checking the timestamp trigger by its output was replaced, because `now()` does not change inside a test transaction; T35.25 checks the trigger definition instead. The first e2e cover check expected a relative image address, but after hydration it is an absolute address on the app's own server; the check now parses the URL (test fix, not an app change). The G1 landing page and feed cards keep placeholders (static page; `get_feed` has no cover, deferred). Specs and the UX spec were not edited; OPEN-DECISIONS §6a is the amendment.
- Checks run: redirect handling verified in the Next.js source and at runtime (200, image/webp); `npm run db:test` 312, 0 failing (T35 26/26); `npm run verify` green (92/92 tests, 68 files scanned, build); Playwright + axe Chromium 20 passed, 4 skipped and WebKit 20 passed, 4 skipped; browser pane D1, D2 and 375 px (0 broken images, empty alt text, 0 requests from the browser to Open Library, no console errors); no leftover e2e posts. Local database: 32/32 books with covers, demo accounts kept.
- Not done: owner check of the 32 matches; Firefox (environment); CI on this branch (nothing pushed).
- Status: committed on `covers-option-a` as `f4a9fb0` (owner approved); pending owner review. Follow-up (owner: "update everything"): CLAUDE.md now names migration 13 and the narrowed Open Library rule; README and AI-PROCESS-SUMMARY show the latest numbers (92/92 tests, 312 pgTAP assertions, T32–T35); earlier log entries left as written. Owner then approved merging into `main` and pushing: `main` fast-forwarded to `1e50fde` and pushed; GitHub Actions CI on `1e50fde` passed all 3 jobs (verify; pgTAP incl. T35; Playwright + axe on Chromium): https://github.com/ilee19-lab/booked/actions/runs/47457592569. The owner then checked the 32 Open Library matches in `docs/testing/D10-SEED-COVER-CHECK.md`: all match; the check is recorded there and in RTM, OPEN-DECISIONS §6a and AI-PROCESS-SUMMARY.

### 2026-12-04 · COVERS-G1 · Real covers on the landing page examples
- Tool / model: Claude Code (Opus 5.5), owner's Windows machine; local Supabase only.
- Goal: the owner asked why the landing page showed no covers (it was left as placeholders in COVERS-A because G1 reads no data, D17) and approved adding them. Branch `landing-covers` from `main` at `111340d`.
- Output: `src/app/(guest)/page.tsx` uses `BookCover` with the four cover IDs written into the page (checked against `supabase/seed.sql` and the owner-verified D10 check); tests `smoke` (unit) and the G1 smoke e2e (4 covers, served by the app, no browser request to Open Library, axe); OPEN-DECISIONS §6a and RTM updated.
- Accepted / changed / rejected: covers come from fixed IDs, not the database, so the page still makes no data request. `/_next/image` is already outside the session proxy, so guests can load covers.
- Checks run: unit tests 93/93 and the rest of `npm run verify` green; Playwright + axe Chromium 20 passed, 4 skipped; browser pane as a guest: 4 covers load, empty alt text, no requests to Open Library, no app errors. WebKit was not consistently green: of 4 full runs, 2 failed on timing (a log-in slower than the 5-second check; axe scanning an onboarding page before its title streamed in), 1 passed, 1 not fully recorded because the command kept only its last lines. Every failing test passed alone; `main` without the change passed its one baseline run; no failure was on a page with covers, and resized covers are reused from the image cache. Recorded as a known test-timing issue in RTM §7; no test was loosened.
- Not done: a fix for the WebKit timing (needs owner approval); more `main` baseline runs (owner chose to finish); CI on this branch (not pushed).
- Status: commit on `landing-covers` approved by the owner; merge and push not approved.
