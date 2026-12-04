# Architecture Overview

Summary for implementers. The authority is SDD v1.5 (Final) §4–§5; if anything here disagrees, the SDD wins.

## 1. Stack (approved)

Next.js (App Router) · React · TypeScript · Tailwind CSS · Supabase Auth, PostgreSQL with RLS, Storage. Hosting: Vercel (I-11). Testing: pgTAP, Vitest, Playwright, axe (I-12). Validation with zod; sessions via `@supabase/ssr` HTTP-only cookies.

## 2. Logical layers

| Layer | Responsibility | Lives in |
|---|---|---|
| UI | Server Components for reads; Client Components only for interaction | `src/app`, `src/components` |
| Server Actions / Route Handlers | `getUser()`, zod validation, one Supabase call (or RPC), error mapping | `src/features/<area>/actions.ts` |
| Data access | Typed queries and RPC wrappers per feature | `src/features/<area>/queries.ts` |
| Database | Authorization, integrity, visibility, counters, shelf sync, recommendations | `supabase/migrations` |

Rule (SDD §8.1): authorization and data integrity live in SQL; everything else in TypeScript.

## 3. Data model (16 tables)

profiles · books (core fields plus `ol_work_id`, `cover_id`, `cover_edition_key` from migration 13; D10 narrowed to the seed books) · tags · book_tags · quiz_questions · quiz_options · quiz_option_tags · quiz_answers · user_preferences · shelf_entries · posts · post_likes · comments · follows · blocks · recommendations.

## 4. Functions

- **Private helpers:** `can_view_profile`, `has_block_with`, `rebuild_recommendations`.
- **Guest-callable (migration 10):** `is_username_available` (boolean only; the single D17 exception).
- **Client-callable:** `get_profile_card`, `get_feed` (INVOKER), `submit_quiz`, `refresh_recommendations`, `suggest_readers`, `book_rating_stats`, `get_blocked_users`, `get_comments`, `get_follow_list`.
- **Triggers:** `handle_new_user`, `set_updated_at`, `set_books_search_vector`, `set_follow_status`, `bump_post_counters`, `sync_shelf_from_update`, `remove_follows_on_block`; `accept_pending_on_public` (D19) **specified, not migrated**.

## 5. Key request paths

- **Sign-up:** live check `is_username_available` → Auth sign-up with metadata → `handle_new_user` creates profile (13+ enforced).
- **Onboarding:** O1/O2 owner updates → O3 `submit_quiz` → preferences, recommendations, `onboarding_completed_at`.
- **Discover:** read `recommendations` + tags; `book_rating_stats` for summaries.
- **Post:** insert into `posts`; reading updates sync the shelf by trigger.
- **Feed:** `get_feed` keyset pages of 20.

## 6. Migration status

9 baseline migrations, plus **migration 10** (M-1, `is_username_available`), **migration 11** (M-2, username immutable) and **migration 12** (F-1, citext username lookups), generated and verified locally; **final approval pending a real `supabase test db` run**. **Migration 13** (`20261204220013_book_covers.sql`, owner approved 4 Dec 2026): `ol_work_id`, `cover_id`, `cover_edition_key` on `books`, no access changes (T35). Later follow-ups, each needing owner approval: D19 trigger; `page_count_median` and the cover in `get_feed`; I-4(b) or I-7(b) if chosen.

## 7. External services

Open Library: **covers only, for the 32 seed books** (D10 narrowed, `docs/decisions/OPEN-DECISIONS.md` §6a). `books.cover_id` is stored; `src/components/books/cover.ts` builds the URL when the page renders and `BookCover` shows it through Next.js image handling (`next.config.ts`: only `https://covers.openlibrary.org/b/id/**`, 30-day cache), so the app server fetches and resizes covers and readers' browsers never contact Open Library. A missing or failing cover falls back to `PlaceholderCover`. No Open Library search or catalog import; those stay conditional on the full D10 test. Email: Supabase Auth (local: Inbucket).
