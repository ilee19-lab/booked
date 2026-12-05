# Decisions Register for Implementation Planning

| | |
|---|---|
| **Date** | 3 December 2026 (owner rulings recorded 3 Dec 2026, 22:41 ET) |
| **Rule** | §1 records owner decisions; they are binding for the specs. §2–§6 are still unresolved. Suggested options are proposals, not rulings. The SDD decision register should mirror §1 at the next SDD revision (see §7). |

## 1. Recorded owner decisions (3 December 2026)

### I-1 · Username availability at sign-up — **Decided**

| | |
|---|---|
| **Decision** | Keep the live availability check during sign-up. Implement it as a narrowly scoped Supabase database function that returns availability only and exposes no user records. Service-role use is **not** expanded; it stays limited to the approved catalog import. |
| **Rationale** | Preserves the approved behavior in SDD §6.1 ("checked before the account is created") without breaking the SDD §8.1 service-role guardrail. |
| **Affected requirements** | FR-001, FR-003, SDD §6.1, D17 (guest access; see implication 3) |
| **Affected specs** | 02 (AUTH-2), 10 (security tests), SECURITY.md, ARCHITECTURE.md, RTM |
| **Implementation implications** | 1. New function, proposed contract: `public.is_username_available(p_username text) returns boolean`; `security definer`, `stable`, `set search_path = ''`; returns false for invalid format; compares case-insensitively (`citext`); returns no ids, names, or row data. 2. `grant execute` to `anon` and `authenticated` on this one function only. 3. **This is the only guest-callable function.** It is a narrow, owner-approved exception to D17 ("guests get no app data"): it reveals only whether a username is taken, which is inherent to any availability check. Residual risk: guests can probe whether usernames exist. Supabase's per-function rate limiting is not built in; app-level limits are P1 (ruling F, I-4). 4. The check is advisory: a race between check and submit is still possible, so the submit path also maps the unique-violation failure to "Username taken". 5. New pgTAP test **T32** (see §7). |
| **Migration required** | **Yes: M-1** → `supabase/migrations/20261203220010_username_availability.sql`. Approved with conditions (3 Dec 2026, 22:46 ET); generated and verified locally; **final approval by the owner, 4 Dec 2026** (see §7). |

### I-8 · Reading interest editing — **Decided**

| | |
|---|---|
| **Decision** | Manual interest editing and quiz retakes stay **P1 (should-have)**. The SDD v1.5 decision and the UX spec placement take precedence over the PRD wording of FR-006. |
| **Rationale** | FR-006 (P0) lists "reading interests" among editable fields, but FR-013 (update preferences) is P1. The SDD scopes P0 interests to those produced by the quiz; editing arrives with FR-013. Keeps P0 smaller with no schema impact. |
| **Affected requirements** | FR-006 (interests part deferred to P1), FR-007 (P0 displays quiz-derived interests), FR-013 (P1), US-002 |
| **Affected specs** | 03 (PROF-4 removed from P0), 04 (QUIZ-2, P1), RTM, SOURCES-REVIEW (C-1) |
| **Implementation implications** | P0 shows interests read-only on P1 and P3. P2 has no interests editor in P0. The PRD ambiguity is documented in SOURCES-REVIEW C-1 and RTM FR-006 so the gap is visible at evaluation. |
| **Migration required** | No. |

### I-2 · Save to Want to Read on a book with another status — **Decided**

| | |
|---|---|
| **Decision** | Never overwrite an existing reading status. If the book is Currently Reading or Read, keep that status and tell the user. |
| **Rationale** | Prevents silent loss of reading state; consistent with D3/D3a, where only reading updates change Currently Reading and Read. |
| **Affected requirements** | FR-020a, D18 |
| **Affected specs** | 05 (DISC-5), UX D2 |
| **Implementation implications** | D2 reads the user's `shelf_entries` row for the book. No row → "Save to Want to Read". `want_to_read` → "Saved to Want to Read" state. `currently_reading` or `read` → no Save action; show the status, e.g. "You're currently reading this" / "You've read this". The save is an **insert only** (no upsert); a conflict on `(user_id, book_id)` is treated as "already on your shelf" and the screen re-reads the status. |
| **Migration required** | No. |

### I-14 · Fewer than 10 recommendations — **Decided**

| | |
|---|---|
| **Decision** | Display up to 10 valid recommendations. Show fewer when fewer are available. Never pad with unrelated books. |
| **Rationale** | Every result must share at least one preference tag (FR-017) and carry an explanation (FR-045); padding would also contradict ruling E. Matches the approved function, which returns at most 10. |
| **Affected requirements** | FR-016, FR-017, FR-045, D9, ruling E |
| **Affected specs** | 05 (DISC-1), UX D1 ("exactly 10" corrected to "up to 10") |
| **Implementation implications** | No count-based layout assumptions; 1–9 results render normally; 0 results show the empty state. |
| **Migration required** | No. |

### I-15 · Book selection from the Post workflow — **Decided**

| | |
|---|---|
| **Decision** | When H2 or H3 opens from Post without a book, show a picker that offers (a) the user's shelf books and (b) the approved P0 catalog browsing. Book search is not a P0 dependency. |
| **Rationale** | Reuses existing P0 capabilities (shelf read-back, D1 browse) without pulling FR-019 (search, P1) forward. |
| **Affected requirements** | FR-024, FR-041, FR-014; FR-019 remains P1 |
| **Affected specs** | 06 (POST-2, POST-3), 05 (browse component reused), UX H2/H3 |
| **Implementation implications** | The picker is a dialog (or sheet on mobile, per UX #4a) with two sections: "Your books" (shelf entries, any status) and "Browse books" (the same paginated catalog list and order as D1). Selecting a book fills H2/H3. No search field in P0. The existing-review rule still applies after selection. |
| **Migration required** | No. |

### I-9 · Settings wording about follow requests — **Decided**

| | |
|---|---|
| **Decision** | Hide the sentence "pending follow requests will be accepted automatically" until follow requests ship in P1. |
| **Rationale** | In a P0 build no follow requests can exist; the D19 trigger is not migrated. |
| **Affected requirements** | FR-039, FR-040 (P1), D19 |
| **Affected specs** | 09 (SET-1), 08 (SOC-1 re-enables it), UX S1 |
| **Implementation implications** | The sentence is controlled by the same release switch that enables follows (spec 08); it ships only together with the D19 migration. |
| **Migration required** | No. |

### I-6 · Username permission — **Decided; database enforcement flagged**

| | |
|---|---|
| **Decision** | No username editing anywhere in the application. Profile updates go through an allowlisted update path that excludes `username`. Direct client database access must not bypass this. |
| **Verification result** | **The existing permissions allow a bypass.** Migration `20261203220008_rls_and_grants.sql` line 33 grants `update (username, display_name, bio, avatar_path, visibility) on public.profiles to authenticated`, and policy `profiles_update_own` permits owners. A signed-in user can therefore change their own username with a direct Data API call, whatever the UI does. |
| **Rationale** | Decision #11 excludes username changes from P0; UI-only enforcement is not enforcement. |
| **Affected requirements** | FR-006, decision #11, NFR-007, SDD §6.3 (profiles column grant), R5 |
| **Affected specs** | 03 (PROF-3), 02 (O1/O2 updates), 10, SECURITY.md, ARCHITECTURE.md |
| **Implementation implications** | 1. App layer: one profile-update Server Action whose zod schema allowlists `display_name`, `bio`, `avatar_path` (P2/O1) and `visibility` (O2/S1 only); unknown keys rejected. 2. **Database enforcement needed before PROF-3 and AUTH-3 ship:** revoke the `username` column privilege. This changes an approved grant (SDD §6.3, R5), so it needs owner approval as a schema change. Sign-up is unaffected: `handle_new_user` inserts the username as a definer function. 3. New pgTAP test **T33**: an owner `update profiles set username = …` fails with a permission error. |
| **Migration required** | **Yes: M-2** → `supabase/migrations/20261203220011_username_immutable.sql`. Approved (3 Dec 2026, 22:46 ET); generated and verified locally; **final approval by the owner, 4 Dec 2026** (see §7). |

### I-11 · Hosting — **Decided**

| | |
|---|---|
| **Decision** | Vercel. |
| **Affected specs** | 01 (FND-1), 10 (environments, deploy), ARCHITECTURE.md |
| **Implementation implications** | Preview deployments per pull request against a non-production Supabase project; production secrets in Vercel environment settings. |
| **Migration required** | No. |

### I-12 · Test tooling — **Decided**

| | |
|---|---|
| **Decision** | Vitest (unit and component), Playwright (end-to-end), axe (automated accessibility, via `@axe-core/playwright`), alongside the approved pgTAP. |
| **Affected specs** | 01 (FND-1, FND-3), 10, TEST-PLAN.md, every spec's test section |
| **Implementation implications** | Component tests with Vitest + Testing Library (jsdom). Playwright projects for Chromium, Firefox, WebKit and three viewports. |
| **Migration required** | No. |

## 2. Unresolved — P1 only (decide before the P1 phase)

| ID | Decision | Blocks | Options | Recommendation | Migration? |
|---|---|---|---|---|---|
| I-4 | Rate-limit counter store (ruling F) | FEED-2/3, SET-4 | (a) External key-value store. (b) Database table | Decide before P1 | (b) yes |
| I-5 | Re-authentication method for deletion (ruling G) | SET-5 | (a) Re-enter password. (b) Email nonce | (a) | No |
| I-7 | Server permission for account deletion | SET-5 | (a) A second, narrow server-only module with the service role. (b) A SECURITY DEFINER function deleting the `auth.users` row | Owner call. Note: your I-1 ruling limits the service role to the catalog import, so (a) would need an explicit exception | (b) yes |

## 3. Unresolved — technical defaults to confirm (do not block P0 start)

| ID | Choice | Default | When needed |
|---|---|---|---|
| I-3 | Discover browse order | Title A–Z | DISC-2 |
| I-10 | Removing avatar location data (SDD §6.4) | Re-encode in the browser via canvas before upload | AUTH-3 |
| I-13 | Progress percentage required for a Progress update? | Optional (schema allows null) | POST-3 |

## 4. Design decisions pending visual review (UX §11.2)

| UX # | Decision | Suggested default |
|---|---|---|
| 1 | Palette, typography, logo | Role-based tokens (UX §3.2) |
| 2 | Responsive breakpoints and navigation behavior | < 768 / 768–1023 / ≥ 1024 px; bottom bar / rail / sidebar |
| 6 | Quiz pagination | Group per view (desktop); question per view (mobile) |
| 8 | Rating-only reviews on book detail | Listed as rating-only rows |
| 9 | P0 state when the user already reviewed the book | Read-only "You've already reviewed this book" |
| 4a | Presentation of the Post options (and the I-15 picker) | Menu or popover; bottom sheet on mobile |
| 11a | Read-only username on Edit Profile | Shown read-only |

## 5. Design choices resolvable during wireframing (UX §11.3)

| UX # | Choice | Suggested default |
|---|---|---|
| 3 | Messages navigation visibility | Hidden |
| 5 | Placeholder cover style | Typographic, deterministic per book, 2:3 |
| 7 | Feed text truncation | 6 lines, in-place "Read more" |
| 10 | Discover empty-state copy | Copy only in P0 |
| 12 | Optional re-read label | Optional; derived from posts |
| 13 | Recommendation explanation tag count | Up to 3, then "and N more" |
| 14 | Password hint text | Match Supabase Auth config |
| — | Icon set, content width, landing copy, verification resend, grid columns, P0 shelf status on P1, wording of the I-2 status message | As stated inline in the UX spec |

## 6. External dependencies

| Dependency | Owner | Blocks | Stand-in |
|---|---|---|---|
| D10 Open Library provider test | Project team | OL columns, covers, production catalog | Placeholders; fixture books. **Narrowed for the 32 seed books (§6a)**; still required for any catalog import |
| T30 merge rehearsal | Project team | Starter catalog import | Fixture books |
| Final quiz questions (10: 6 direct, 4 fun, 3 groups) | Project team | Final O3 copy | Draft questions |
| Final tag vocabulary (30–40) | Project team | Quiz options, explanations, D10 title list | Draft tags |
| D19 follow-up migration approval | Owner | Spec 08 follow requests | None needed in P0 |
| D10 follow-up migration approval (after D10) | Owner | Covers in UI and feed | Placeholders. **Migration 13 approved for three fields (§6a)**; cover in `get_feed` not included |
| PRD PDF and project plan edits (SDD §3) | Project team | Documentation only | SDD §3 is authoritative |

## 6a. D10 narrowed to the seed books (owner decision, 4 Dec 2026)

The owner approved real covers for the 32 seed books ("option A", recommendations A–D). This narrows D10; it does not mark D10 as passed.

| | Decision |
|---|---|
| **A · Scope** | D10 is narrowed to the 32 seed books, each matched to Open Library and checked by hand (`docs/testing/D10-SEED-COVER-CHECK.md`: 32/32 works, 32/32 covers; verified by the owner on 4 Dec 2026, all 32 match). **Future catalog imports stay conditional** on the full D10 test (50 titles) and the T30 merge rehearsal. |
| **B · Migration 13** | `20261204220013_book_covers.sql` adds `ol_work_id`, `cover_id` and `cover_edition_key` to `books` (nullable; format checks; `ol_work_id` unique). **`page_count_median` stays out.** No RLS, policy or grant changes. Verified by T35 (26 assertions). |
| **C · Image loading** | Option 2: covers load through Next.js image handling. The app server fetches the cover from `covers.openlibrary.org` (only `/b/id/…` paths are allowed), follows Open Library's redirect to archive.org, resizes and caches it for 30 days. Readers' browsers never contact Open Library. Redirect handling was verified before building (200, image/webp). |
| **D · Local database** | Migration 13 and the 32 verified values were applied to the existing local database without a reset; demo accounts kept. |

**What this changes in the specs.** Where a spec or the UX spec says "placeholder cover until D10" (spec 05 REQ-DISC-02 and §4, UX §4.1, D1, D2), seed books now show their real cover, and the placeholder stays the fallback for any book without a cover or whose image fails (UX §4.2). Those documents are not edited; this section is the amendment.

**Still deferred, not removed:** the cover in `get_feed` and on H1 feed cards (spec 07: "no cover in feed cards until the D10 follow-up migration adds it to `get_feed`"); page counts; Open Library search and external results (DISC-6); the starter catalog import.

**G1 landing (owner decision, 4 Dec 2026, after the merge):** the four example books on the landing page show real covers. Their cover IDs are written into the page and match the owner-verified seed values, so the page still makes no data request and guests still have no table access (D17). Covers load through the same Next.js image handling, so a guest's browser never contacts Open Library; the placeholder remains the fallback.

## 7. Migrations and documentation required by §1

| ID | Migration | From | Status | Needed before |
|---|---|---|---|---|
| **M-1** | `20261203220010_username_availability.sql`: adds `public.is_username_available(text)`; PUBLIC revoked; EXECUTE to `anon`, `authenticated`. Revised: no DB trimming (matches sign-up exactly); explicit citext operator | I-1 | **Final approval (owner, 4 Dec 2026).** T32 36/36 under real pgTAP (`supabase test db`, local stack) | AUTH-2 |
| **M-2** | `20261203220011_username_immutable.sql`: table-level UPDATE revoke **plus explicit `REVOKE UPDATE (username)`**; re-grant UPDATE on the four approved columns | I-6 | **Final approval (owner, 4 Dec 2026).** T33 26/26 under real pgTAP; effective privileges verified (f, f, t, t, t, t) | AUTH-3, PROF-3, SET-1 |
| **F-1** | `20261203220012_citext_username_lookups.sql`: re-creates `get_profile_card` and `get_follow_list` with `OPERATOR(extensions.=)` / `OPERATOR(extensions.>)`; migration 7 untouched | Owner decision 3 Dec 2026 (22:57 ET): fix by follow-up migration | **Final approval (owner, 4 Dec 2026).** T34 36/36 under real pgTAP; index condition confirmed | PROF-2 (P3 lookups), SOC-2 (lists) |

**Approval status of migrations 10–12: final approval given by the owner on 4 Dec 2026** (FND-2). Evidence: a `supabase test db` run on the local Supabase stack (CLI 3.5.0, Postgres 17.12) passed all 98 pgTAP assertions (T32 36/36, T33 26/26, T34 36/36), and the manual checks in `docs/testing/DB-MIGRATION-TEST-INSTRUCTIONS.md` passed (profile privileges f, f, t, t, t, t; citext `Index Cond`). Migrations 1–9 alone were also validated first. Nothing is applied to the remote project; remote environments are migrated later by the documented deployment process (spec 10).

Condition checklist, permission changes, assumptions, bypass review, and rollback: `docs/security/SECURITY.md` §5. Proposed SDD text: `SDD-AMENDMENT-M1-M2.md`.

New tests: **T32** (M-1), **T33** (M-2), **T34** (F-1). T31 stays reserved for D16.

SDD follow-up (documentation only): proposed edits are listed in `SDD-AMENDMENT-M1-M2.md`; not yet applied to the SDD.
