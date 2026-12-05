# AI Development Process Summary · Booked.

Purpose: a short, readable account of how AI assistance was used to build Booked., written for the HCI course submission. The detailed, entry-by-entry record is [AI-LOG.md](AI-LOG.md); requirement-level status is in [RTM.md](../traceability/RTM.md). This summary adds no new decisions; every claim below points to one of those records or to the git history.

Period: 3–4 December 2026 (by the system clock; the owner's schedule calls the last stage "Sunday"). Tools: Claude (Opus 5.5) for planning, then Claude Code (Opus 5.5) in the desktop app on the owner's Windows machine for implementation. Owner and decision-maker: the student (Imani).

## 1. How the work was organized

**Roles.** The owner set requirements, approved every plan, decided every open question, and controlled git. The AI acted as a senior engineer: it read the sources, proposed plans, wrote code and tests, ran checks, and reported. It did not make product decisions.

**Sources of truth.** SDD v1.5 (Final), the approved migrations, the UI/UX spec, the implementation specs, and the decisions register, in that order (see `CLAUDE.md`). When sources disagreed, the AI reported the conflict and the owner ruled; the ruling went into `docs/decisions/OPEN-DECISIONS.md` and the RTM.

**LOOP workflow** for every task (`docs/process/WORKFLOW.md`):

1. **Look**: read the spec, the relevant migrations and the current code.
2. **Orient**: write a plan with the open questions and a recommendation for each; wait for owner approval.
3. **Operate**: implement in small steps.
4. **Prove**: run tests, linting, type checks, accessibility checks and the build; walk through the screens by hand; then update the RTM and the AI log.

**Standing restrictions** set by the owner (4 Dec 2026) and followed throughout:

- No edits to existing documents or migrations without approval.
- No remote Supabase changes.
- Explain and get approval for any destructive database command.
- No new features or requirement changes.
- No commits or pushes without approval.
- No secrets in code.
- Never skip or weaken tests.
- Never claim "done" without verified acceptance criteria.

**Approval model changed once.** It started with a stop for review after every task. On 4 Dec the owner switched to milestone-based approvals: the AI could finish a whole approved milestone without stopping, but still had to ask before:

- any feature or requirement change;
- any schema, migration, RLS or security decision;
- any destructive database operation;
- new dependencies;
- commits and merges.

This saved time and kept the owner in control of every decision that matters.

## 2. Timeline

| Date | Stage | What the AI did | Owner decisions |
|---|---|---|---|
| 3 Dec | Planning | Turned the SDD, UX spec and earlier plan into implementation specs 00–10, an RTM, test plan, security and architecture notes, and raised 15 issues (I-1–I-15) | Ruled on the eight P0-blocking issues (I-1, I-2, I-6, I-8, I-9, I-11, I-12, I-14, I-15) |
| 3 Dec | Migrations 10–12 | Wrote username-availability (I-1), username-immutability (I-6) and citext-lookup (F-1) migrations with pgTAP tests | Approved each migration and the "new migration, never edit an old one" rule |
| 4 Dec | FND-1, FND-2 | Scaffolded Next.js, tooling and CI file; started the local Supabase stack; ran real pgTAP (98/98) | Approved scaffold choices, image downloads, migrations 10–12 final approval |
| 4 Dec | First vertical slice | Sign-up, email verification, log in, profile, privacy, quiz, recommendations | `proxy.ts` instead of `middleware.ts`, local email confirmation, draft seed content, avatar upload deferred |
| 4 Dec | FND-3 | Ported the SDD security tests T1–T30 to pgTAP (286 assertions) | T30 deferred, T20/T3/T16 split, CI pinned |
| 4 Dec | DISC-2–5 | Catalog browse, book detail, reviews list, Save to Want to Read | Five UI and paging decisions; DISC before password reset |
| 4 Dec | Milestone D | My profile page, demo script | Deadline moved to Saturday; scope reduced; reviews/feed deferred, not removed |
| 4 Dec | Rehearsal, POST-2, FEED-1 | Rebuilt the database from scratch and re-ran everything; then reviews and the home feed | Approved the reset and the Saturday plan |
| 4 Dec | Final testing (Sunday plan) | Full re-run of every check; this summary | — |
| 4 Dec | Book covers (COVERS-A) | Matched the 32 seed books to Open Library, migration 13 with pgTAP T35, covers on D1, D2 and P1 through Next.js image handling | Narrowed D10 to the seed books; approved migration 13 (three fields, no page counts) and applying it without a reset; work kept on branch `covers-option-a` |

Git history on `main`: nine local commits, each approved by the owner (`5c36f71` baseline through `b2f4e66` Saturday). With the owner's approval, the project was then published as the public repository https://github.com/ilee19-lab/booked (`main` at `d82d17e`, 4 Dec 2026).

## 3. What the AI produced, and what was changed or rejected

The AI wrote most of the code, tests and process documentation. The owner reviewed plans and results, not every line. Examples where AI output was **changed or rejected** before acceptance:

- **Framework template:** from the generated Next.js template, the AI removed:
  - rendering-model flags that no spec asked for;
  - Google fonts, demo images and a second AI-instructions file.
  Visual and architectural choices belong to the specs.
- **Migration 11 (username immutability)** was revised after owner review. The first version missed a column-level permission that still allowed username updates. It now revokes it explicitly.
- **Migration 10 (username availability)** first trimmed spaces while sign-up did not. That would let the two disagree, so the trimming was removed.
- **A pgTAP index test passed for the wrong reason.** It accepted a full scan that merely named the index. It was tightened to require a real index lookup.
- **Sign-up error messages:** probing local Auth showed that a taken username and a missing 13+ confirmation return the same unspecific error. So the 13+ and username rules are checked in both the browser and the server before sign-up, instead of relying on the database error.
- **Lint flagged the first username-availability field** (state set inside an effect). It was rewritten to derive its state from the last server answer.

## 4. Problems caught by testing (and by hand)

Automated tests and manual walkthroughs found real bugs in AI-written code before the owner saw them:

| Problem | Found by | Fix |
|---|---|---|
| WebKit clicks landed before React was ready | Playwright on WebKit | Tests wait for the page to be ready; all forms use `method="post"` so a password can never end up in the URL |
| Book detail failed on every book (ambiguous database relationship) | First run of D2 | Name the exact relationship (`posts_author_id_fkey`) |
| Back after Save lost the scroll position | Playwright F2 | Removed a cache-clearing call in the Save action |
| Shelf read-back returned other readers' public shelves | Manual review of the query | Filter to the signed-in reader (privacy itself is still enforced by RLS) |
| "Log out" wrapped, then the header overflowed at 320 px | Manual walkthrough at 320 / 375 / 1440 px | Tighter spacing, header links wrap |
| A manual review on Dune broke a test assumption | Re-running e2e after a demo | The test checks only its own reader's review |
| Hidden star radios could not be clicked by Playwright | e2e for reviews | Click the visible star label, as a user does |

**Security mutation check (FND-3).** Five deliberate security regressions were planted one at a time inside rolled-back transactions, for example public read access on posts and an open "accept follow" policy. Each one made a test fail, which shows the security tests actually detect problems. No defect was found in the approved migrations.

**Mistakes made by the AI itself** (all caught before commit):

- a regex that matched too much;
- test queries that depended on database search paths;
- a script that would have truncated the RTM (stopped by its own check before writing);
- a wrongly escaped pattern in a template string.

## 5. Human verification

The owner:

- approved every plan, migration, reset and commit;
- answered every open decision.

The AI walked through the full journey by hand in the app's browser at 320, 375 and 1440 px:

- sign up → verify → log in → profile → privacy → quiz → recommendations → book → save → My profile → write a review → see it on Home;
- the star rating was tested with the keyboard only (arrow keys and visible focus ring).

## 6. Final test evidence (Sunday plan, run 4 Dec 2026)

Run on `main` at `b2f4e66`, local Supabase stack (Postgres 17.12), Node 24.22.0.

| Check | Result |
|---|---|
| `npm run verify` (types, lint, format, unit and component tests, forbidden-pattern scan, production build) | Green: **87/87** tests in 13 files; scan of 66 files clean; build OK |
| `npm run db:test` (pgTAP T1–T30, T32–T34) | **286 assertions, 0 failing** (3 skipped as approved deferrals) |
| Playwright + axe, Chromium (375 / 768 / 1440) | **20 passed, 4 skipped**, 0 failed |
| Playwright + axe, WebKit (375 / 768 / 1440) | **20 passed, 4 skipped**, 0 failed |
| Test data clean-up | 0 leftover test posts after both runs |
| Accessibility (axe, serious and critical) | 0 issues on every tested screen |
| GitHub Actions CI, first run (commit `d82d17e`) | **All 3 jobs passed**: verify, pgTAP, Playwright + axe on Chromium ([run 47439872717](https://github.com/ilee19-lab/booked/actions/runs/47439872717)) |

**After the book covers work** (branch `covers-option-a`, commit `f4a9fb0`, 4 Dec 2026): `npm run verify` green with **92/92** tests in 14 files and 68 files scanned; pgTAP **312 assertions, 0 failing** (T35 26/26); Playwright + axe **20 passed, 4 skipped** on Chromium and on WebKit; 0 leftover test posts.

The 4 skipped e2e tests are by design: the data-heavy journeys run once per engine at desktop width to stay under the local sign-in rate limit (30 per 5 minutes).

## 7. Limitations: what could not be verified

- **Firefox** does not start on this Windows build (a system library error), even after reinstalling. It is an environment issue, not an app issue, and it is untested.
- **CI** could not run until the project was published. Its first GitHub Actions run (4 Dec 2026, commit `d82d17e`) passed all three jobs. The nightly 9-project browser matrix is planned but not set up.
- **Hosted Supabase** has not been tested. Everything ran on the local stack only; SDD §17.2 asks for a hosted re-run, which waits for owner approval of a remote environment.
- **Seed content** (quiz, tags, books) is a draft written by the AI. The 32 seed books show real Open Library covers (D10 narrowed by the owner; the owner's check of the 32 matches is pending). Catalog import, page counts and feed covers still wait for the full D10 test.
- **The owner's own walkthrough and visual review** remain the final acceptance step. The visual design is provisional.

## 8. Scope at submission

**Working end to end:** sign up with email verification, log in and out, profile setup, privacy choice, quiz, personalized recommendations with explanations and Refresh, catalog browse, book detail with reviews, Save to Want to Read, My profile, Write a review, Home feed with Load more.

**Deferred, not removed** (kept in the RTM §7 with their specs and decisions):

- password reset (approved design, outstanding P0);
- reading updates (POST-3);
- the Post action and book picker (POST-1);
- other readers' profiles (PROF-2);
- edit profile and settings (PROF-3, SET-1);
- avatar upload;
- follower lists;
- operational checks (OPS-1).

## 9. Reflection on using AI

- **What worked:**
  - Writing specs and a decisions register before coding meant the AI rarely had to guess.
  - Every guess it did make was visible as an "[Open]" item.
  - Tests at three levels caught the AI's own bugs: database security (pgTAP), unit and component tests, and browser journeys with accessibility checks.
- **What needed the human:**
  - product trade-offs (scope cuts when the deadline moved);
  - security-sensitive changes (migrations, resets);
  - judging what "done" means.
  The approval rules kept those decisions with the owner.
- **Cost of the safeguards:** stopping for approval slowed early progress. Switching to milestone approvals kept the safety rules while letting routine work continue.
