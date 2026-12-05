# Requirements Traceability Matrix (RTM)

| | |
|---|---|
| **Baseline** | PRD draft as amended by SDD v1.5 §3 (FR-039–045, FR-020a, US-008a/b, US-013–017) |
| **Status column** | Planned → In progress → Implemented → Verified. All rows start at **Planned**. |
| **Tests** | T-numbers = SDD security and behavior tests (pgTAP). PW = Playwright flow. AX = axe scan. U = unit. M = manual. |

## 1. Functional requirements

| Req | Summary | Pri | Spec · REQ | Task | Tests | Status |
|---|---|---|---|---|---|---|
| FR-001 | Create account | P0 | 02 · AUTH-01 | AUTH-2 | U zod; trigger pgTAP; T32; PW F1 | Planned (M-1) |
| FR-002 | Log in / out | P0 | 02 · AUTH-02; 09 · SET-02 | AUTH-1, SET-1 | PW F1, F8 | Planned |
| FR-003 | Validate registration fields, incl. live username availability (I-1) | P0 | 02 · AUTH-03 | MIG-1, AUTH-2 | U; component; T32; PW error paths | Planned (M-1) |
| FR-004 | Block guests | P0 | 01 · FND-04; 02 · AUTH-04 | FND-4 | U middleware; T6; anon API check | Planned |
| FR-005 | Create profile | P0 | 02 · AUTH-07 | AUTH-2, AUTH-3 | PW F1 | Planned |
| FR-006 | Edit name, bio, image (P0); interests (**P1**, see §5) | P0 / P1 | 03 · PROF-01, PROF-09, PROF-10 | MIG-2, PROF-3; QUIZ-2 (P1) | PW; T33; U strict schema; M avatar metadata | Planned (M-2) |
| FR-007 | Show interests and activity | P0 | 03 · PROF-02 | PROF-1 (own, P1); PROF-2 (others, P3) | U `profile-format`; PW P1 interests, own review, empty states; T1–T4 | Own profile implemented locally, pending owner review; P3 (others) planned |
| FR-008 | View accessible profiles | P0 | 03 · PROF-03 | PROF-2 | T1, T4, T34; PW P3 variants | Planned (migration 12) |
| FR-009 | Provide quiz | P0 | 04 · QUIZ-01 | QUIZ-1 | PW O3 | Planned |
| FR-010 | Collect genres, themes, interests | P0 | 04 · QUIZ-02 | QUIZ-1 | pgTAP tags | Planned (content external) |
| FR-011 | Validate quiz responses | P0 | 04 · QUIZ-03 | QUIZ-1 | pgTAP `submit_quiz`; U | Planned |
| FR-012 | Save responses | P0 | 04 · QUIZ-04 | QUIZ-1 | pgTAP | Planned |
| FR-013 | Update preferences (incl. FR-006 interest editing, I-8) | P1 | 04 · QUIZ-07; 03 · PROF-09 | QUIZ-2 | pgTAP retake; PW F11 | Planned |
| FR-014 | Browse books | P0 | 05 · DISC-01 | DISC-2 | U `browse-cursor`; PW F2 (browse, Next page, Back) | Implemented locally, pending owner review (fixtures until D10) |
| FR-015 | Title, author, description, cover | P0 | 05 · DISC-02 | DISC-2, DISC-3, COVERS-A | PW F2 (D2 header, description; cover on D1 and D2, empty alt, served by the app, no browser request to Open Library); U `book-cover`; U `smoke` (G1 covers); PW G1 smoke (4 covers, served by the app, no browser request to Open Library); T35; M placeholder; M owner cover check (32/32 match, 4 Dec 2026) | Implemented locally, pending owner review. **Real covers for the 32 seed books** (D10 narrowed, OPEN-DECISIONS §6a); placeholder for any other book and on failure; G1 example covers fixed in the page (COVERS-G1, no data request); feed cards still placeholder (deferred) |
| FR-016 | Personalized recommendations (up to 10, never padded, I-14) | P0 | 05 · DISC-03, DISC-06 | DISC-1 | pgTAP rebuild; PW F1 incl. fewer-than-10 | Planned |
| FR-017 | Compare preferences with book tags | P0 | 05 · DISC-04 | DISC-1 | pgTAP; U explanation | Planned |
| FR-018 | Details from results | P0 | 05 · DISC-05 | DISC-1, DISC-2, DISC-3 | PW F2 (card → D2) | Implemented locally, pending owner review |
| FR-019 | Search | P1 | 05 · DISC-12 | DISC-6 | PW | Planned |
| FR-020 | Organize books | P1 | 09 · SET-06 | SET-3 | PW | Planned |
| FR-020a | Save to Want to Read; never overwrite an existing status (I-2) | P0 | 05 · DISC-11; 03 · PROF-06 | DISC-5, PROF-1 | C `save-button`; PW F2 save + D2 reload + **P1 read-back**; PW no-overwrite (conflict keeps Currently Reading) | Implemented locally, pending owner review |
| FR-021 | Status categories | P1 | 09 · SET-06 | SET-3 | pgTAP enum (R6) | Planned |
| FR-022 | Saved books on profile | P1 | 09 · SET-06 | SET-3 | PW | Planned |
| FR-023 | Submit rating | P0 | 06 · POST-01 | POST-2 | pgTAP CHECK; U `review-form` (rating required, 1–5, keyboard star input); PW F3 from D2 (no rating → "Choose a rating") | Implemented locally (from D2), pending owner review |
| FR-024 | Publish review (book picker per I-15) | P0 | 06 · POST-02–04 | POST-2; POST-1 (Post action + picker) | pgTAP unique index; U `review-form`; PW F3 from D2 (publish → "Review published", one review per book, direct duplicate insert → 23505) | Partly implemented: writing from D2 works; **Post action and book picker (I-15) deferred** |
| FR-025 | Ratings and reviews on book page | P0 | 05 · DISC-09, DISC-10 | DISC-3, DISC-4 | pgTAP D4/D4a (T17–T24); U `discovery-format`; PW F2 (2 ratings → "Fewer than 3 ratings"; 4, 4, 5 → "4.33 out of 5 · 3 ratings"; private review absent) | Implemented locally, pending owner review |
| FR-026 | Edit / delete own reviews | P1 | 06 · POST-08 | POST-4 | pgTAP grants; PW | Planned |
| FR-027 | Authenticated feed | P0 | 07 · FEED-01 | FEED-1 | U `routing` (`/home` protected); PW H1 for signed-in readers; AX H1 | Implemented locally, pending owner review |
| FR-028 | Reviews and updates in feed | P0 | 07 · FEED-02, FEED-05 | FEED-1 | pgTAP `get_feed`; U `feed` (review and progress cards, cursor); PW H1 (text review shown; rating-only and private author absent; Load more past 20 with no duplicates) | Implemented locally, pending owner review |
| FR-029 | Identify author | P0 | 07 · FEED-03 | FEED-1 | U `feed`; PW H1 card identity | Implemented locally (display name and @username; avatar placeholder pending avatar task), pending owner review |
| FR-030 | Like posts | P1 | 07 · FEED-07 | FEED-2 | pgTAP D12c | Planned |
| FR-031 | Comment on posts | P1 | 07 · FEED-08, FEED-09 | FEED-3 | pgTAP D12; PW F6 | Planned |
| FR-032 | Follow readers | P1 | 08 · SOC-01 | SOC-1 | pgTAP follows; PW F5 | Planned |
| FR-033 | Followed activity in feed | P1 | 07 · FEED-04 (amended by D7) | FEED-1 | pgTAP `get_feed` | Planned (as amended) |
| FR-034 | Identify similar readers | P1 | 08 · SOC-03 | SOC-3 | pgTAP `suggest_readers` | Planned |
| FR-035 | Compare shared genres/interests | P1 | 08 · SOC-03 | SOC-3 | pgTAP | Planned |
| FR-036 | Show suggested readers and shared interests | P1 | 08 · SOC-03, SOC-04 | SOC-3 | pgTAP D6; PW F7 | Planned |
| FR-037 | Private messaging | P2 | — | — | — | **Excluded from MVP** |
| FR-038 | Restrict message access | P2 | — | — | — | **Excluded from MVP** |
| FR-039 | Public / private profile (S1 copy per I-9) | P0 | 02 · AUTH-08; 03 · PROF-04; 09 · SET-01 | AUTH-4, PROF-2, SET-1 | T1–T5; PW F8 | Planned |
| FR-040 | Follow requests | P1 | 08 · SOC-02 | SOC-1, SOC-2 | pgTAP incl. D19 test | Planned (D19 migration) |
| FR-041 | Reading updates (book picker per I-15) | P0 | 06 · POST-05, POST-06 | POST-3 | pgTAP shelf trigger; PW F4 | Planned |
| FR-042 | 13+ confirmation | P0 | 02 · AUTH-05 | AUTH-2 | pgTAP trigger; PW | Planned |
| FR-043 | Block | P1 | 09 · SET-03, SET-04 | SET-2 | T-block tests; PW F9 | Planned |
| FR-044 | Delete account | P1 | 09 · SET-05 | SET-5 | T31; PW F10 | Planned (I-5, I-7) |
| FR-045 | Recommendation explanations | P0 | 05 · DISC-07 | DISC-1 | U formatter; PW | Planned |

## 2. Nonfunctional requirements

| Req | Summary | Spec | Verification | Status |
|---|---|---|---|---|
| NFR-001 | Consistent, accessible navigation | 01 | M; AX | Planned |
| NFR-002 | Desktop, tablet, mobile | 01, 10 | M at 320/768/1024/1440; PW viewports | Planned |
| NFR-003 | Keyboard and accessible labels | all | AX; M keyboard | Planned |
| NFR-004 | Contrast | 01 (tokens) | AX; token contrast check | Planned (final after UX #1) |
| NFR-005 | No noticeable delays | 10 | LCP ≤ 2.5 s check | Planned |
| NFR-006 | Established authentication | 01, 02 | Supabase Auth; review | Planned |
| NFR-007 | Authorization | all | T1–T30, T32–T34 | Planned |
| NFR-008 | Privacy | 03, 05, 07 | T1–T24; network assertions | Planned |
| NFR-009 | Reliability | 10 | PW suites green; M walkthroughs | Planned |
| NFR-010 | Maintainability | 01 | Folder structure review | Planned |
| NFR-011 | Browser compatibility | 10 | PW Chromium, Firefox, WebKit | Planned |

## 3. User stories

| Story | Pri | Specs | Flow | Status |
|---|---|---|---|---|
| US-001 Create account | P0 | 02 | F1 | Planned |
| US-002 Create profile (interests from quiz in P0; editing P1, I-8) | P0 | 02, 03 | F1 | Planned |
| US-003 Quiz | P0 | 04 | F1 | Planned |
| US-004 Browse recommendations | P0 | 05 | F1, F2 | Planned |
| US-005 Book details | P0 | 05 | F2 | Planned |
| US-006 Rate and review | P0 | 06 | F3 (from D2) | Implemented locally from D2, pending owner review; Post action deferred |
| US-007 Community feed | P0 | 07 | H1 e2e | Implemented locally, pending owner review |
| US-008a Save to Want to Read | P0 | 05, 03 | F2 (incl. P1 read-back) | Implemented locally, pending owner review |
| US-008b Organize by status | P1 | 09 | — | Planned |
| US-009 Like and comment | P1 | 07 | F6 | Planned |
| US-010 Follow readers | P1 | 08 | F5 | Planned |
| US-011 Discover similar people | P1 | 08 | F7 | Planned |
| US-012 Private message | P2 | — | — | **Excluded** |
| US-013 Post reading updates | P0 | 06 | F4 | Planned |
| US-014 Private profile | P0 | 02, 03, 09 | F8 | Planned |
| US-015 Accept / decline requests | P1 | 08 | F5 | Planned |
| US-016 Block | P1 | 09 | F9 | Planned |
| US-017 Delete account | P1 | 09 | F10 | Planned |

## 4. Coverage check

- P0 FRs: 23 PRD (per SDD §7.1) + FR-020a, FR-039, FR-041, FR-042, FR-045 = **28**, all mapped to a spec, task, and test.
- All P0-blocking I-numbers are decided (3 Dec 2026). Rows marked M-1 or M-2 cannot reach **Verified** until that migration (10 or 11) passes final review, is applied, and its test (T32, T33) passes under real pgTAP in CI. Both tests pass locally (3 Dec 2026).

## 5. Priority ambiguity: FR-006 reading interests (I-8)

- **Ambiguity:** the PRD lists FR-006 (P0) as including editing "reading interests", while FR-013 (update reading preferences) is P1. The UX spec places the interests editor in P1.
- **Resolution (owner, 3 Dec 2026):** SDD v1.5 takes precedence. In P0, FR-006 covers display name, biography, and profile image; reading interests come from the quiz and are shown read-only (FR-007). Manual interest editing and quiz retakes are delivered with FR-013 in P1.
- **Effect on coverage:** FR-006 is traced as P0 for name, bio, image and P1 for interests. The P0 count in §4 is unchanged (28), since FR-006 stays a P0 row.
- **Doc fix:** when the PRD PDF is amended (SDD §3), FR-006 should be reworded to match.

## 6. Task progress (foundation)

Foundation tasks implement no FR directly; they enable the rows above. Statuses follow the same scale.

| Task | Enables | Tests in place | Status |
|---|---|---|---|
| FND-1 · Scaffold, lint/format, Vitest, Playwright, axe | NFR-002 (PW viewports 375/768/1440), NFR-003 (AX tooling), NFR-010 (structure), NFR-011 (PW Chromium, Firefox, WebKit); REQ-FND-03 / REQ-FND-08 static check | U smoke (Vitest + Testing Library); U `check-forbidden` (5 cases); PW + AX smoke on 9 projects; CI file (local only) | **Approved by the owner** (4 Dec 2026), with the documented outstanding issues. Firefox projects cannot launch on the owner's Windows machine (environment issue, see AI-LOG); Chromium and WebKit pass. Vercel project deferred by the owner. |
| FND-2 · Local Supabase stack, migrations, generated types | REQ-FND-01, REQ-FND-02; NFR-007 groundwork; gate for MIG-1–MIG-3 | Migrations 1–9 applied alone (`db reset --version 20261203220009`), then 1–12; read-only catalog checks at both points; **real pgTAP T32 (36), T33 (26), T34 (36) pass, 98/98** via `supabase test db`; manual privilege and index checks from DB-MIGRATION-TEST-INSTRUCTIONS pass; types generated and compiled | **Approved by the owner** (4 Dec 2026). Local only; nothing linked or pushed. Migrations 10–12 given final owner approval on the same evidence (OPEN-DECISIONS §7). |
| FND-4 · Supabase server/browser clients; `src/proxy.ts` (session refresh, guest and onboarding redirects) | FR-004 (block guests); REQ-FND-03 (getUser only), REQ-FND-08 (no service-role key); NFR-007 | U `routing` (6); U `check-forbidden`; PW guest redirects (/discover, /onboarding/quiz → /login) and completed-onboarding redirect (O1 → D1) | Implemented and verified locally (4 Dec 2026); **pending owner review**; uncommitted on branch `fnd-4-supabase-clients`. Next 16 `proxy.ts` replaces `middleware.ts` (owner decision). |
| FND-5 · Provisional tokens; guest, onboarding and app frames; form and status components | NFR-002, NFR-003, UX §4.7–4.9 | U smoke (G1); AX on every slice screen at 375/768/1440 (Chromium, WebKit) | Implemented and verified locally (4 Dec 2026); **pending owner review**; uncommitted on branch `fnd-4-supabase-clients`. Full responsive navigation deferred (approved). |
| FND-6 · Draft seed: 30 tags, 10 quiz questions in 3 groups (D8 shape, 53 options), 32 tagged fixture books | REQ-QUIZ-05 groundwork; data for FR-016, FR-017 | `supabase/seed.sql`; used by the PW slice test | Implemented and verified locally (4 Dec 2026); **pending owner review**; uncommitted on branch `fnd-4-supabase-clients`. **DRAFT content** (external dependency). Seed users A–E deferred (approved). |
| AUTH-1 · G1 landing; G3 log in and log out | FR-002 (log in / out), US-001 | U `errors` (generic login error); PW generic login error; PW log in → O1; AX G3 | Implemented and verified locally (4 Dec 2026); **pending owner review**; uncommitted on branch `fnd-4-supabase-clients`. Password reset deferred (approved); no reset link shown. |
| AUTH-2 · G2 sign-up: metadata, 13+, username rules, live availability (I-1) | FR-001, FR-003 (incl. I-1), US-001 | U `validation`, U `errors`, C `username-field` (checking / available / taken / no call on bad format); PW sign-up → Mailpit verify → log in; PW username taken; PW 13+ error; AX G2 | Implemented and verified locally (4 Dec 2026); **pending owner review**; uncommitted on branch `fnd-4-supabase-clients`. Duplicate username at sign-up returns Auth "Database error saving new user" (verified against local GoTrue) and is shown as "Username taken". |
| AUTH-3 · O1 profile setup via allowlisted `updateProfile` (I-6) | FR-005 (create profile: display name, bio), I-6 | U `validation` (strict profile schema rejects `username`); PW O1 prefilled, saves, → O2; AX O1 | Implemented and verified locally (4 Dec 2026); **pending owner review**; uncommitted on branch `fnd-4-supabase-clients`. Avatar upload deferred (approved decision 5b). |
| AUTH-4 · O2 privacy choice | FR-005 (privacy choice), D1 | PW Public preselected, required copy visible, Private saved; AX O2 | Implemented and verified locally (4 Dec 2026); **pending owner review**; uncommitted on branch `fnd-4-supabase-clients`. |
| QUIZ-1 · O3 quiz, client limits, one `submit_quiz` call, → D1 | FR-009–FR-012; REQ-QUIZ-01–06, US-003 | U `quiz-logic` (grouping, max cap, single choice, genre required, 22023 mapping); PW genre-missing, max-3 disables, Back keeps answers, submit → D1; AX O3 | Implemented and verified locally (4 Dec 2026); **pending owner review**; uncommitted on branch `fnd-4-supabase-clients`. Layout uses one group per view on every size (UX #6 is open; mobile one-question view not built). |
| DISC-1 · D1 recommendations (≤ 10, never padded), explanations, Refresh | FR-016, FR-017, I-14, D9 (FR-018 needs D2, deferred) | U `discovery-format` ("Because you like …", rating threshold); PW D1 shows 1–10 cards with explanations, Refresh; AX D1 | Implemented and verified locally (4 Dec 2026); **pending owner review**; uncommitted on branch `fnd-4-supabase-clients`. Cards are not links (D2 deferred); empty-state copy provisional (UX #10 open). |
| FND-3 · pgTAP security suite T1–T30 in `supabase/tests/001–030`, shared transactional fixtures (users A–E), CI `database` job | NFR-007; SDD §6.5, §9.4, §5.5, §12.8, §17.2; REQ-FND (pgTAP in CI) | 188 new assertions (185 pass, 3 skipped as deferred) + T32–T34 98 = **286, 0 failing**, twice in a row, local Postgres 17.12; 5 planted regressions each caught; per-T status in §8 | Implemented and verified locally (4 Dec 2026); **pending owner review**; uncommitted on branch `fnd-3-pgtap-suite`. CI job not executed locally; first GitHub Actions run passed (4 Dec 2026, run 47439872717). |
| DISC-2 · D1 catalog browse: shared book card (one link to D2), 24 per page, title A–Z with id tiebreak (I-3), keyset Next / Previous with the position in the URL | FR-014, FR-018, REQ-DISC-01, UX §4.1 | U `browse-cursor` (round-trip, malformed → first page, direction); U `routing` (`/books/*` protected); PW F2 browse + Next page + Back to same page and scroll; AX D1 | Implemented and verified locally (4 Dec 2026); **pending owner review**; uncommitted on branch `disc-2-5-book-detail`. Rating format now two decimals everywhere ("4.33 out of 5 · 3 ratings", owner decision 2). |
| DISC-3 · D2 book detail: header (placeholder cover, title, authors, first published year, rating summary), description; not found, loading, error states; Discover nav marked current only on D1 | FR-015, FR-018, FR-025, UX D2 | PW F2 D2 content; PW not-found (unknown and malformed ids); PW guest → log in; AX D2 and not-found | Implemented and verified locally (4 Dec 2026); **pending owner review**; same branch. Write review / Post update omitted until POST-2/3 (owner decision 1, no dead ends). No page count (D10). |
| DISC-4 · D2 reviews: newest first, read under RLS, rating as text, rating-only rows listed | FR-025, D4, D4a | U `discovery-format` (rating text, UTC date); PW F2 (private reviewer's review absent with no placeholder, their rating counted); pgTAP T17–T24 | Implemented and verified locally (4 Dec 2026); **pending owner review**; same branch. Rating-only rows listed per the suggested default of [Open · Visual review #8]. Reader names are not links until P3 exists (PROF-2). Up to 50 reviews shown. |
| DISC-5 · D2 Save to Want to Read (insert only, I-2) | FR-020a, I-2 | U `shelfState`; C `save-button` (save, conflict shows stored status, error keeps button, no Save for existing rows); PW F2 save → confirmation → reload still saved; PW conflict keeps Currently Reading | Implemented and verified locally (4 Dec 2026); **pending owner review**; same branch. P1 read-back test outstanding until PROF-1 (owner decision 4). Status wording is the UX example text ([Open · Wireframing]). |
| PROF-1 · P1 My profile: header (initials placeholder avatar, display name, @username, bio, follower and following counts), quiz interests (read-only, I-8), Want to Read, Reviews (rating-only listed), Reading updates; loading and error states; Profile link in the header | FR-007 (own), FR-020a / D18 (read-back), US-008a, REQ-PROF-02, REQ-PROF-06 | U `profile-format` (counts, initials, update labels); U `routing` (`/profile` protected); PW F2 P1 read-back (saved book, own rating-only review, interests, Profile marked current); PW empty P1 (three empty states); AX P1 (filled and empty); manual walkthrough at 320, 375 and 1440 px | Implemented and verified locally (4 Dec 2026, Milestone D); **pending owner review**; uncommitted on branch `milestone-d-prof-1`. Edit profile (P2) and Settings (S1) are not shown until they exist (no dead ends); counts are text (lists are P1); avatar is an initials placeholder until the avatar task. Reading updates show the empty state until POST-3. |
| POST-2 · H2 Write review from D2 (book preselected): keyboard star rating (radio group, "N of 5 stars"), optional text ≤ 5,000 with counter, rating-only notice while text is empty, Publish → D2 "Review published"; existing-review read-only state; insert only (23505 → "already reviewed") | FR-023, FR-024 (from D2), REQ-POST-01–04, US-006 | U `review-form` (schema, no rating blocks publish, notice, input kept on failure); PW F3 from D2; PW duplicate blocked in UI and by the database; AX H2; manual keyboard check (arrow keys, focus ring) at 375 px | Implemented and verified locally (4 Dec 2026, Saturday plan); **pending owner review**; uncommitted on branch `saturday-reviews-feed`. Post action and book picker (POST-1, I-15) deferred. Rating-only notice wording provisional. Existing-review state uses the suggested default of [Open · Visual review #9]. |
| FEED-1 · H1 Home feed: one `get_feed` call per page (visibility and rating-only exclusion in the database), review and reading-update cards (identity → activity → book → text → time), 20 per page with Load more (keyset, no duplicates, announced, focus to first new post), empty state to Discover, loading and error states; Home link; `/home` is now where returning readers land (quiz still ends on D1) | FR-027–FR-029, REQ-FEED-01–06, US-007 | U `feed` (cards, own-name link to P1, progress text, cursor schema); U `routing`; PW H1 visibility (text review shown; rating-only and private reviewer absent), Load more past 20 with no duplicates; AX H1; manual check at 320 / 375 px | Implemented and verified locally (4 Dec 2026, Saturday plan); **pending owner review**; same branch. Full text shown (truncation is [Open · Wireframing #7]). Other readers' names are plain text until P3 (PROF-2). Post action at the top of H1 waits for POST-1. Likes and comments are P1. |
| **Final test run** (4 Dec 2026, Sunday plan) · full re-run on `main` at `b2f4e66`, local stack only | All rows above | `npm run verify` green: 87/87 unit and component tests (13 files), forbidden-pattern scan 66 files, build; pgTAP **286, 0 failing**; Playwright + axe Chromium **20 passed, 4 skipped** and WebKit **20 passed, 4 skipped** (375/768/1440; data-heavy journeys at desktop only, by design); 0 serious or critical axe issues; 0 leftover test posts | Verified locally; **pending owner review**. Not run: Firefox (environment), CI (no remote), hosted Supabase (not approved). Process write-up: `docs/ai-log/AI-PROCESS-SUMMARY.md`. |
| **First CI run on GitHub** (4 Dec 2026) · GitHub Actions on `main` at `d82d17e`, public repository https://github.com/ilee19-lab/booked | NFR-007, NFR-011; REQ-FND (pgTAP in CI) | Job 1 `npm run verify` (types, lint, format, unit and component tests, forbidden-pattern scan, build); job 2 pgTAP T1–T30, T32–T34; job 3 Playwright + axe on Chromium with a local Supabase stack started inside CI. All 3 passed (https://github.com/ilee19-lab/booked/actions/runs/47439872717) | Verified on GitHub. Still not run: Firefox, the nightly 9-project browser matrix, hosted Supabase (not approved). |
| COVERS-A · Real covers for the 32 seed books (D10 narrowed, owner decision 4 Dec 2026, OPEN-DECISIONS §6a): migration 13 (`ol_work_id`, `cover_id`, `cover_edition_key`), seed values, `BookCover` through Next.js image handling on D1, D2 and P1, placeholder fallback | FR-015, REQ-DISC-02, UX §4.1–4.2, NFR-003 | pgTAP **T35 26/26**, whole suite **312, 0 failing**; U `book-cover` (5: URL rules, empty alt, placeholder when no cover, fallback on error); PW F2 (cover on D1 and D2 with empty alt, served by the app, **no browser request to Open Library or archive.org**); AX D1 and D2; `npm run verify` green (92/92 tests, 68 files scanned, build); Playwright + axe Chromium 20 passed, 4 skipped and WebKit 20 passed, 4 skipped; M browser pane D1, D2, 375 px; `docs/testing/D10-SEED-COVER-CHECK.md` | Implemented and verified locally (4 Dec 2026); owner approved the merge into `main` (`1e50fde`, pushed); **GitHub Actions CI passed all 3 jobs** ([run 47457592569](https://github.com/ilee19-lab/booked/actions/runs/47457592569)); **owner checked the 32 matches: all match** (4 Dec 2026) |
| COVERS-G1 · G1 landing example books show real covers (owner decision 4 Dec 2026, after the COVERS-A merge): cover IDs written into the page, matching the owner-verified seed values; no data request (D17); `BookCover` with placeholder fallback | FR-015, UX G1, D17, NFR-003 | U `smoke` (4 covers, empty alt, fixed cover-ID URLs); PW G1 smoke (4 covers served by the app, no browser request to Open Library or archive.org, axe); M browser pane as a guest (4 covers load, no app errors); `npm run verify` green (93/93 tests, 68 files scanned, build); Playwright + axe Chromium 20 passed, 4 skipped; WebKit see §7 (timing) | Implemented and verified locally (4 Dec 2026) on branch `landing-covers`; pending owner review |

## 7. Outstanding and deferred (after the first vertical slice)

Approved deferrals, kept here so nothing is lost:

- **FND-3** done locally (see §8), pending owner review. What remains of it:
  - **T30** merge rehearsal: OUTSTANDING until the catalog-import task (merge procedure not built or approved; depends on D10).
  - **T20** real upload validation (over 2 MB, PDF) through the Storage API: tracked for the avatar-upload task.
  - **T3, T16** black-box Data API checks (anon key, user session over HTTP): deferred to OPS-1.
  - **T29** and the whole suite on the hosted Supabase project (SDD §17.2): outstanding until the owner approves a remote environment.
  - ~~CI `database` job written but never run (no GitHub remote).~~ Resolved: the repository was published to https://github.com/ilee19-lab/booked (owner approved, 4 Dec 2026), and the first CI run on `d82d17e` passed all three jobs: verify, pgTAP database security tests, Playwright + axe on Chromium (https://github.com/ilee19-lab/booked/actions/runs/47439872717).
- **AUTH-1 password reset (G3 reset flow): OUTSTANDING P0, next task** (owner chose DISC-2–5 first; still in scope). Approved decisions (4 Dec 2026): (1) token links through a new email template; (2) sign the reader out after a successful update and show "Password updated" on log in; (3) show "At least 6 characters" from one constant that mirrors `config.jsonc`; (4) the same generic "email sent" message whether or not an account exists.
- **AUTH-3** avatar upload (decision 5b).
- **FND-6** seed users A–E.
- **FND-5** full responsive navigation by breakpoint.
- **DISC-2–DISC-5** done locally (see §6), pending owner review. What remains of them:
  - **Write review / Post update** on D2: added with POST-2 / POST-3.
  - Reader names on D2 review cards link to P3 / P1 with PROF-2.
  - ~~Completed users still land on `/discover` (H1 not built).~~ Resolved by FEED-1: returning readers land on `/home`.
- **COVERS-A** (real covers, D10 narrowed to the 32 seed books, OPEN-DECISIONS §6a) merged into `main` and pushed (owner approved); the owner checked the 32 matches, all match (`docs/testing/D10-SEED-COVER-CHECK.md`, 4 Dec 2026). Remaining: cover in `get_feed` and on H1 feed cards; page counts; catalog import and external search (all still conditional on the full D10 test and T30, **deferred, not removed**).
- **PROF-1** done locally (Milestone D), pending owner review. Remaining: Edit profile and Settings actions on P1 (with PROF-3 / SET-1), follower lists (P1 scope), real avatar (avatar task).
- **POST-2 and FEED-1** done locally (Saturday plan), pending owner review. Remaining: the **Post action and book picker (POST-1, I-15)**; feed truncation (Wireframing #7); author links to P3 (PROF-2).
- **PROF-2–3, POST-1, POST-3, SET-1, OPS-1** (rest of P0). **Reading updates (POST-3)** stay deferred as future work (owner, 4 Dec 2026), not removed; H1 and P1 already display updates when they exist.
- **Fresh-database rehearsal (4 Dec 2026, owner approved):** `supabase db reset` on the local stack only (127.0.0.1:54322, no linked project) rebuilt the database from migrations 1–12 and `seed.sql` (0 users, 32 books, 30 tags, 10 active questions, 53 options, 118 book tags, avatars bucket). Then: pgTAP 286, 0 failing; `npm run verify` green (77 unit tests); Playwright Chromium and WebKit at 3 widths, 20 passed and 4 desktop-only skips each; no posts left behind. The whole journey works on a clean install.
- **Scope note (owner, 4 Dec 2026):** Reviews (POST-2, FR-023–FR-025 writing side), Reading updates (POST-3) and the Social feed (FEED-1, FR-027–FR-029) remain in the product scope and the original requirements. Their implementation is **deferred, not removed**, until the core journey (sign up → profile → quiz → recommendations → profile and save) is stable and verified. If time allows before submission they will be revisited; otherwise they are future work. Their specs (06, 07), design decisions and RTM rows stay unchanged.
- Open items used with provisional defaults, not finalized: UX #6 (one group per view on all sizes), UX #10 (D1 empty-state copy), draft quiz and tag content, Visual review #8 (rating-only reviews listed on D2), D2 shelf-status wording, UX #13 (up to 3 explanation tags), D1 grid columns.
- **Known issue, WebKit e2e timing (4 Dec 2026):** with 6 browsers in parallel on this machine, WebKit runs sometimes fail on timing alone: a log-in still "Logging in…" after the 5-second URL check (F2 tests), or axe scanning an onboarding page before its `<title>` has streamed in (slice sign-up journey). Of 4 full WebKit runs on branch `landing-covers`, 2 failed this way, 1 passed and 1 was not fully recorded (only its last lines were saved; it listed the same sign-up tests); `main` without the change passed its 1 run; every failing test passed when re-run on its own (12/12, 3/3); no failure was on a page with covers, and resized covers are served from the image cache after the first run. Treated as a pre-existing test-timing weakness, not an app defect. A fix (longer waits for slow steps, or fewer parallel workers) is a test change for owner approval; **not done**.
- Known issues: if the reader fully reloads D2 and then presses Back, the browser returns to D1 at the top, not the saved scroll position (the page itself is right); normal D1 → D2 → Back keeps the position. No (title, id) index on `books` for browse paging: fine for the fixture catalog, worth reviewing with the catalog import (would need an approved migration). Firefox does not start on this Windows build (environment); forms submitted before the page's JavaScript loads reload the page without saving (now `method="post"`, so nothing appears in the URL).

## 8. Security test suite T1–T30 (FND-3)

Files are `supabase/tests/0NN_*.test.sql` (NN = T-number), run with `npm run db:test` (`supabase test db`) on the **local** stack only. Every file builds users A–E inside its own transaction from `supabase/tests/_fixtures/` and rolls back. Status: **Passed** = every assertion passes locally; **Partial** = the database part passes and a named part is deferred; **Deferred** = not written, with the gate given. None is blocked. Local Postgres 17.12, 4 Dec 2026.

| Test | SDD source | File | Assertions | Status | Notes |
|---|---|---|---|---|---|
| T1 | §9.4 | 001_function_search_path | 3 | Passed | All DEFINER functions (and all INVOKER ones) pin `search_path=''` |
| T2 | §9.4 | 002_function_execute_grants | 7 | Passed | Approved I-1 exception: `is_username_available` is anon-executable (also T32.10) |
| T3 | §9.4 | 003_private_helpers_not_callable | 8 | Partial | Database permissions pass; HTTP Data API call deferred to OPS-1 |
| T4 | §9.4 | 004_profile_card_columns | 6 | Passed | |
| T5 | §9.4 | 005_search_path_pinned | 4 | Passed | |
| T6 | §9.4 (D4, D4a) | 006_rating_threshold | 5 | Passed | |
| T7 | §9.4 | 007_submit_quiz_isolation | 6 | Passed | |
| T8 | §9.4, §9.3 | 008_submit_quiz_validation | 8 | Passed | |
| T9 | §9.4 | 009_server_only_writes | 7 | Passed | |
| T10 | §9.4, §9.2 | 010_quiz_retake_worked_example | 3 | Passed | Worked example matched row by row |
| T11 | §9.4 | 011_refresh_recommendations_isolation | 4 | Passed | |
| T12 | §9.4 | 012_suggest_readers | 5 | Passed | Private exclusion is the proposed D6 behavior in migration 7 |
| T13 | §9.4 | 013_follow_status | 7 | Passed | Naming `status` on insert is refused by column privilege; the follower's update matches no row (RLS), so it stays pending |
| T14 | §9.4 (D15) | 014_signup_metadata | 7 | Passed | |
| T15 | §9.4 | 015_feed_visibility | 6 | Passed | |
| T16 | §9.4 | 016_anon_denied | 5 | Partial | Database permissions pass; black-box anon-key API checks deferred to OPS-1 |
| T17 | §5.5 (D2) | 017_rating_only_review | 5 | Passed | |
| T18 | §5.5 (D3, D3a) | 018_shelf_sync | 6 | Passed | |
| T19 | §5.5 (D5, D12c) | 019_post_likes_privacy | 5 | Passed | |
| T20 | §5.5 (D11, §6.4) | 020_storage_and_shelf_writes | 11 (2 skipped) | Partial | Storage folder policy, bucket limits and shelf writes pass; real oversize and PDF uploads (Storage API) tracked for the avatar-upload task |
| T21 | §5.5 | 021_private_review_visibility | 4 | Passed | |
| T22 | §5.5 (D12, D12b) | 022_blocked_profile_cards | 8 | Passed | |
| T23 | §5.5 (D12b) | 023_blocked_list_grants_nothing | 13 | Passed | |
| T24 | §5.5 (D5, D12c) | 024_like_identities_hidden | 5 | Passed | |
| T25 | §12.8 (R2) | 025_get_comments | 8 | Passed | |
| T26 | §12.8 (R2, R2b) | 026_get_follow_list | 12 | Passed | |
| T27 | §12.8 (R5) | 027_profile_system_columns | 7 | Passed | |
| T28 | §12.8 (R4, R6, R7) | 028_constraints | 6 | Passed | |
| T29 | §12.8 (R3) | 029_book_search | 6 | Partial | **Verified locally only**; hosted re-run (§17.2) outstanding until a remote environment is approved |
| T30 | §12.8, §12.7 (R9) | 030_merge_rehearsal_deferred | 1 (skipped) | Deferred | Outstanding until the catalog-import task; no merge procedure created |
| T35 | Migration 13 (D10 narrowed, OPEN-DECISIONS §6a) | 035_book_covers | 26 | Passed | New columns, types and format checks; `ol_work_id` unique; `page_count_median` absent; readers read but cannot write covers; guests no access; one policy, RLS on; triggers unchanged. Not part of the SDD T1–T30 list |

**Overlap with T32–T34 (98 assertions, unchanged):** T2 ↔ T32.10 (anon executes only the availability check); T1 ↔ T32.06, T34.05–06 (three functions); T4 ↔ T34.07 (card columns); T14 ↔ T33.02–03 (format, uniqueness); T16 ↔ T32.15–16; T26 ↔ T34 follow-list privacy; T27 ↔ T33.10 (four updatable columns). Each T-number is still tested in full in its own file.
