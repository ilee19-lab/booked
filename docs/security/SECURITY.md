# Security and Privacy Notes

Authority: SDD v1.5 §6 (access control), §8 (guardrails), §9.4 (function review), §12 (rulings). This file summarizes for implementers; it does not change any rule.

## 1. Principles

1. **The database enforces privacy.** RLS on every table; one visibility rule (`private.can_view_profile`) with blocking built in (`private.has_block_with`).
2. **Guests get nothing** (D17), with one documented exception: `anon` can execute exactly one function, `public.is_username_available(text)` (migration 10, I-1), which returns a boolean only. `anon` has no table access.
3. **Verified identity only.** Server code uses `getUser()`; never `getSession()`.
4. **Least privilege.** Column grants limit what clients can write (profiles: display_name, bio, avatar_path, visibility, per migration 11; posts update: rating, body, progress_percent). Profile writes also go through one allowlisted Server Action (I-6).
5. **No service role in the app** except the catalog import module (reaffirmed by the I-1 ruling). Account deletion (P1) is open as I-7.
6. **Plain-text rendering** of all user content; provider HTML stripped at import.

## 2. Privacy matrix (summary of SDD §6.2)

Public profile: everything visible. Private profile: card only for non-followers; full for owner and accepted followers. Private review text hidden on book pages but rating counted anonymously; summary only at ≥ 3 ratings. Comments visible to anyone who can see the post. Likes: count and "liked by you" only. Avatars always public. Blocks: hidden both ways, indistinguishable from a missing account. Quiz answers and recommendations: owner only.

## 3. Threats and controls

| Threat | Control | Verified by |
|---|---|---|
| Reading another user's private content via the Data API | RLS with `can_view_profile` | T1–T5, API checks |
| Inferring a block | Card function returns nothing; identical Not found UI | T-block tests; PW P3 |
| Inferring hidden reviews | No counts or placeholders; D4a threshold in `book_rating_stats` | pgTAP; UX review |
| Listing likers | `post_likes` select own rows only; no function returns user ids | D12c tests |
| Forging quiz results or recommendations | No client write privileges; `submit_quiz` validates in one transaction | §9.3–9.4 tests |
| Posting as someone else | `author_id` default + insert policy | pgTAP |
| Manipulating counters or post type | Column grants exclude them | pgTAP |
| Privilege escalation through DEFINER functions | `search_path = ''`, schema-qualified names, `auth.uid()` checks; 14 DEFINER functions reviewed | T1 catalog check, §9.4 |
| Avatar abuse or location leak | Storage policy (own folder, type, 2 MB); client re-encode drops EXIF (I-10) | M; storage tests |
| XSS through user text | Plain-text rendering; no `dangerouslySetInnerHTML` | Static check |
| Account enumeration | Generic login and reset messages | PW |
| Brute force | Supabase auth rate limits on | Config review |
| Spam on social writes (P1) | App-level limits (ruling F); **known bypass via direct Data API accepted** | P1 tests |
| Username probing by guests | `is_username_available` reveals only taken/free (inherent to any availability check); no ids or records; format-invalid input returns false. **Residual risk accepted with I-1 until P1 rate limiting** (ruling F, I-4) | T32 |
| Book covers (D10 narrowed, migration 13): the app server fetching an attacker-chosen address through the image endpoint | `next.config.ts` `remotePatterns` allows only `https://covers.openlibrary.org/b/id/**`; any other address is refused (400). Cover URLs are built from the stored integer `cover_id` only; readers cannot write `books` (T35.17–T35.23). Open Library's redirect to archive.org is followed by the server (at most 3 hops). Readers' browsers never contact Open Library, so it never sees reader IP addresses. Covers are decorative (empty alt text). | T35; U `book-cover`; PW F2 (no browser request to Open Library or archive.org) |
| Changing one's own username directly through the Data API | Possible under migration 8's grant (verified locally); **closed by migration 11**; app action also allowlists fields | T33 |

## 4. Configuration checklist (per environment)

- Email confirmation on; site and redirect URLs set; auth rate limits on.
- Password policy as configured (documented in UX #14 once set).
- Storage bucket `avatars` public-read, policy-restricted writes.
- Secrets only in host environment settings; `.env.local` git-ignored.
- Security Advisor clean before release.

## 5. Migrations 10 and 11 (M-1, M-2): permission changes, assumptions, and bypass review

### 5.0 Approval status

Migrations 10, 11 and 12 (M-1, M-2, F-1) are **pending final approval until they pass under real pgTAP with `supabase test db` on the local Supabase stack** (`docs/testing/DB-MIGRATION-TEST-INSTRUCTIONS.md`). None has been applied to a remote project.

### 5.1 Permission changes

| Object | Before | After |
|---|---|---|
| `public.is_username_available(text)` (new) | — | EXECUTE: `anon`, `authenticated` only. PUBLIC revoked explicitly. SECURITY DEFINER, `search_path = ''`, returns one boolean. |
| `public.profiles` UPDATE (authenticated) | username, display_name, bio, avatar_path, visibility | display_name, bio, avatar_path, visibility |
| `get_profile_card`, `get_follow_list` (migration 12) | text comparison under empty search_path | citext comparison; **permissions, security settings and return shape unchanged** |
| Everything else | unchanged | unchanged |

### 5.2 Verification (revised after owner review, 3 Dec 2026, 22:53 ET)

Environment: fresh PostgreSQL 16.15 with the Supabase stand-in; migrations 1–11 applied in order. **Not yet run under real pgTAP or `supabase test db`**: the sandbox has no network, no pgTAP package, no Supabase CLI, and no running Docker daemon.

| Check | Method | Result |
|---|---|---|
| What migration 8 granted on `username` | `pg_attribute.attacl` after migrations 1–9 | **Column-level** `UPDATE(username)` for `authenticated`; no table-level UPDATE (`relacl` = `authenticated=r`) |
| Baseline bypass | `has_column_privilege(authenticated, username, UPDATE)` after 1–9 | **true** (owner could rename via Data API; reproduced) |
| Table-level revoke alone | Same checks in a rolled-back transaction | Column entries cleared in PG16 (all five false). Migration 11 still adds the explicit `REVOKE UPDATE (username)` as you required, so the result does not depend on that behavior. |
| Effective privileges after 1–11 | `has_table_privilege` / `has_column_privilege` | Table UPDATE false; username false; display_name, bio, avatar_path, visibility true; id, age_confirmed_at, onboarding_completed_at, created_at, updated_at false; anon and PUBLIC false |
| Direct behavior (no test harness) | Raw SQL as `authenticated` owner | Username only → `permission denied`; username + display_name → `permission denied`; four permitted fields → `UPDATE 1`, values saved |
| citext comparison under `search_path = ''` | Expression test and EXPLAIN | Bare `=` resolved to **`text = text`** (case-sensitive, sequential scan). Revised M-1 uses `OPERATOR(extensions.=)`: case-insensitive and **Index Only Scan on `profiles_username_key`** |
| Tests | T32 (36), T33 (26), T34 (36) via the pgTAP stand-in | 98/98 pass |

### 5.2a Finding F-1 and migration 12 (owner decision: fix by follow-up migration)

**Finding.** `get_profile_card` and `get_follow_list` (migration 7) compared usernames with a bare `=` (and `>` for the list cursor). Under `search_path = ''` these resolved to case-sensitive `text` operators: uppercase input such as `/u/Reader_A` returned "not found", and the predicate could not be an index condition (EXPLAIN showed only a filter). No privacy impact.

**Fix.** `20261203220012_citext_username_lookups.sql` re-creates both functions with `CREATE OR REPLACE`, generated from migration 7's text; a diff shows only four changed predicates (owner lookup `OPERATOR(extensions.=)` in both functions; cursor `OPERATOR(extensions.>)` in both list branches). Migration 7 is not edited.

**Verification (local PostgreSQL 16.15, stand-in):**
- Function properties before and after migration 12 are byte-identical: SECURITY DEFINER, STABLE, `search_path = ""`, owner `postgres`, ACL `authenticated=X` (no anon, no PUBLIC), and the result columns.
- EXPLAIN under `search_path = ''`: new predicate → `Index Cond: (username OPERATOR(extensions.=) …)` on `profiles_username_key`; old form → `Filter: ((username)::text = …)` only. The cursor predicate is also an index condition.
- T34 (36 assertions) passes: uppercase, lowercase and mixed case return identical cards and lists (including cursor pages); block, private-list, owner-only-requests and guest rules unchanged.

### 5.3 Security assumptions

1. Functions are owned by the migration role (`postgres`), as for the 14 existing DEFINER functions. A dedicated low-privilege owner role was considered and not used: it would add a role, a column grant, and an RLS policy for that role, and ownership transfer to a new role is unreliable on hosted Supabase. The function body is a single `EXISTS` on the unique username, so the definer's rights cannot reach other data.
2. `anon` and `authenticated` keep Supabase's default USAGE on schema `public`; the function needs nothing else.
3. Supabase's `auth.uid()` and JWT settings behave as in the stand-in (the tests set both `request.jwt.claims` and `request.jwt.claim.sub`).
4. The service role remains server-only and is used only by the catalog import (I-1 ruling).
5. The app never reads the username from auth user metadata; `profiles.username` is the only source.

### 5.4 Bypass review

| Path | Result |
|---|---|
| Direct UPDATE of `username` (Data API, GraphQL) | Blocked by the column privilege (T33.13, T33.14) |
| Upsert via INSERT … ON CONFLICT | Blocked: no client INSERT on profiles (T33.15) |
| RLS policies | `profiles_update_own` restricts rows, not columns; columns are restricted by grant. Both now apply (T33.22). |
| Client-callable functions | None writes `username`. `submit_quiz` updates only `onboarding_completed_at`. |
| Triggers | `handle_new_user` runs on INSERT only; changing auth metadata later does not touch profiles (T33.23). `set_updated_at` writes only `updated_at`. |
| Availability function used to read data | Returns one boolean; exact citext equality only; invalid input → false without errors (T32.17–T32.28) |
| Check says available, then someone else takes the name | Unique constraint rejects the second sign-up with 23505 (T32.32–T32.35) |
| Guest access widened beyond the function | T32.10 asserts it is the only public/private function `anon` can execute; T32.15–16 confirm no table or other function access |
| **Not ruled out by tests** | (a) The service role and the `postgres` role can still change usernames (by design; server and dashboard only). (b) Any **future** migration that re-grants table-level UPDATE on `profiles` would silently reopen the path: T33.10 will fail in CI if that happens. (c) Supabase Auth admin APIs can change metadata, which is harmless per assumption 5. (d) Timing differences in the availability check reveal nothing beyond the boolean it already returns. |

### 5.5 Rollback strategy

Never edit or delete applied migrations. Roll back with a new forward migration, only with owner approval:

- **Undo M-1:** `drop function public.is_username_available(text);` The sign-up form then falls back to mapping the unique-violation error on submit to "Username taken" (the advisory-check fallback already in spec 02).
- **Undo F-1 (migration 12):** re-run the two `create or replace function` statements exactly as in migration 7 (bare `=` and `>`). Permissions are kept by `CREATE OR REPLACE`.
- **Undo M-2 (not recommended: it reopens the bypass):** `revoke update on table public.profiles from authenticated; grant update (username, display_name, bio, avatar_path, visibility) on public.profiles to authenticated;`
- Order: either can be rolled back independently. Before a remote rollback, run T32/T33 to confirm the state being left, and update this section, the SDD amendment note, and the RTM.
