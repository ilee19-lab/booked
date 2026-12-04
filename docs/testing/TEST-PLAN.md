# Test Plan and Strategy

| | |
|---|---|
| **Scope** | MVP P0 release, then P1 |
| **Tooling** | pgTAP (SDD); Vitest (unit and component), Playwright (E2E), axe via `@axe-core/playwright` (approved 3 Dec 2026, I-12). Hosting: Vercel previews per PR (I-11). |
| **Rule** | A spec is done only when its acceptance criteria pass and its tests run in CI (specs/README §6) |

## 1. Test levels

| Level | What | Tool | Where | Gate |
|---|---|---|---|---|
| Database / security | RLS, grants, functions, triggers, CHECKs: T1–T30, T32 (M-1), T33 (M-2); T31 with deletion | pgTAP via `supabase test db` | CI on every PR | Must pass before merge (SDD §6.5) |
| Unit and component | zod schemas mirroring DB limits; the strict profile-update allowlist; component states (username field, Save button by shelf status, picker); error mapping; formatters (explanations, rating summary, cursors); middleware redirect logic | Vitest | CI | Must pass |
| Integration | Server Actions against the local Supabase stack with seed users A–E | Vitest + local stack | CI | Must pass |
| End-to-end flows | F1–F4, F8 (P0); F5–F7, F9–F11 (P1) | Playwright (Chromium, Firefox, WebKit; mobile, tablet, desktop viewports) | CI (P0 flows); nightly for full matrix | P0 flows must pass for release |
| Accessibility | axe on all 15 P0 screens and key states (errors, dialogs, empty) | axe-core with Playwright | CI | No serious or critical issues |
| Manual | Keyboard-only, screen reader (VoiceOver / NVDA), 200 % zoom, 320 px reflow, persona walkthroughs | — | Before each release | Checklist signed |
| Performance | LCP on H1, D1, D2 | Lighthouse (mobile profile) | Before release | ≤ 2.5 s |

## 2. Functional testing

Each spec's Given/When/Then criteria become test cases with the same IDs (e.g. `05-AC-03`). Edge cases required by the UX fixture list (UX §7), plus the 3 Dec decisions (fewer than 10 recommendations; Save on a Currently Reading or Read book; picker with an empty shelf): truly empty feed; no recommendations; books with 0, 2, 3 ratings; missing cover; locked, requested, following, blocked profiles; rating-only review; re-read history; privacy transitions; invalid avatar.

## 3. Integration testing

- First vertical slice end to end (sign-up → profile → quiz → recommendations) as soon as DISC-5 lands.
- Cross-spec effects: reading update → shelf → recommendations exclusion; review → D2 summary threshold → feed (text only); privacy change → P3 variant and feed visibility for another user.

## 4. Security testing

- pgTAP T1–T30 (sources: SDD §9.4 T1–T16, §5.5 T17–T24, §12.8 T25–T30), plus:
  - **T32** `supabase/tests/032_username_availability.test.sql` (36 assertions): function shape (single boolean, DEFINER, empty search_path, explicit citext operator); PUBLIC revoked; anon and authenticated may execute; it is the only function anon may execute; guest checks (free, taken, private account, untrimmed input rejected like sign-up); guest still cannot read profiles or call other functions; invalid input (null, empty, short, long, oversized, uppercase, hyphen, control character, injection-style) returns false without errors; no information leak (wildcard, prefix, extension); race: available → first sign-up succeeds → second fails 23505; signed-in checks.
  - **T33** `supabase/tests/033_username_immutable.test.sql` (26 assertions): sign-up assigns the username and still enforces format and uniqueness; no table-level UPDATE; exactly four updatable columns; anon and PUBLIC have none; no UPDATE entry on `username` remains in the column ACL; no client INSERT; owner cannot change username directly, mixed with other fields, or via upsert; owner can update all four permitted fields; CHECK limits still apply; other users' rows still protected; auth metadata change does not alter the username.
  - **T34** `supabase/tests/034_citext_username_lookups.test.sql` (36 assertions, migration 12 / F-1): both functions keep SECURITY DEFINER, STABLE, empty search_path, argument and return columns, and grants (authenticated only); both use the citext operators; the predicate is an index condition on `profiles_username_key` (and the old form is not); uppercase, lowercase and mixed case return identical cards, follower and following lists, and cursor pages; blocks, private lists, owner-only requests and guest denial unchanged.
- **Approval gate for migrations 10–12:** all of T32–T34 (and T1–T30) must pass under real pgTAP with `supabase test db`; see `DB-MIGRATION-TEST-INSTRUCTIONS.md`.
- Black-box API checks with the anon key and with user B's session against user A's data (tables and RPCs), including attempts to: write `quiz_answers`, `recommendations`, counters, `post_type`; insert as another author; read `post_likes` user ids; read a private profile's posts; reach a blocked user's card.
- Static checks: no `getSession()` in server code; no service-role key outside allowed modules; no `dangerouslySetInnerHTML`.
- Supabase Security Advisor before each release.

## 5. Responsive testing

Viewports 320, 375, 768, 1024, 1440 px (final breakpoints after UX #2). Check: navigation pattern switch; no horizontal scroll; keyboard and navigation never cover primary actions; covers keep 2:3 without layout shift; grids reflow.

## 6. Accessibility testing

NFR-001–004 plus design-plan targets: WCAG 2.1 AA contrast, visible focus, 44 px targets, announced status and errors, dialog focus management, reduced motion, text equivalents for stars, progress, and quiz limits.

## 7. Test data

- **Seed users A–E** (SDD §9.4): public, private, follower, blocked pairs.
- **Fixture books** with draft tags; ratings arranged for 0/2/3 thresholds. Never seeded to production.
- **Draft quiz** matching D8 (10 questions, 3 groups, genre required).

## 8. Entry and exit criteria

- **Entry (per spec):** dependencies done; blocking decisions recorded.
- **Exit (P0 release):** all P0 acceptance criteria pass; T1–T30 green; P0 Playwright and axe green; manual checklist signed; RTM rows Verified; open issues either resolved or explicitly accepted.

## 9. Defect handling

Severity: Critical (privacy leak, data loss, broken P0 flow) blocks release; Major (workaround exists) fix before release unless accepted; Minor logged. Any privacy defect also adds a regression pgTAP or API test.
