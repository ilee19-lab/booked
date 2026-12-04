# Booked.

A social book discovery web app (HCI student project). Next.js (App Router), React, TypeScript and Tailwind CSS, with Supabase (Auth, PostgreSQL with Row Level Security, Storage).

Start with [`CLAUDE.md`](CLAUDE.md) and [`docs/README.md`](docs/README.md). The source documents (PRD, SDD v1.5, UI/UX Design Handoff) are in [`docs/sources/`](docs/sources/).

## Requirements

- Node.js 24 (see `.nvmrc`) and npm
- Git
- Docker Desktop and the Supabase CLI 3.5 or later (for the local database)

## Setup

```bash
npm install
npx playwright install    # one-time download of the Chromium, Firefox and WebKit test browsers
```

Environment variables go in `.env.local`, which Git ignores. Never commit real keys. Copy `.env.example` to `.env.local`, then fill in the local values printed by `npm run db:status` (`API_URL` → `NEXT_PUBLIC_SUPABASE_URL`, publishable key → `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY`). These are local-only development values.

## Commands

| Command                                   | What it does                                                                      |
| ----------------------------------------- | --------------------------------------------------------------------------------- |
| `npm run dev`                             | Start the development server at http://localhost:3000                             |
| `npm run build` / `npm start`             | Build for production / serve the production build                                 |
| `npm run typecheck`                       | Check TypeScript types                                                            |
| `npm run lint`                            | Check code with ESLint                                                            |
| `npm run format` / `npm run format:check` | Format code with Prettier / check formatting only                                 |
| `npm test` / `npm run test:watch`         | Unit and component tests (Vitest)                                                 |
| `npm run e2e`                             | Browser tests with accessibility checks (Playwright + axe), 3 browsers × 3 widths |
| `npm run check:forbidden`                 | Fail on `getSession(` in server code or the service-role key in app code          |
| `npm run verify`                          | Run every check above except `e2e`, then build                                    |

`npm run e2e` builds the app and serves it on port 3100. To run one browser only: `npx playwright test --project=chromium-desktop`.

## Local database (Supabase)

Everything runs on your machine in Docker. **Never** run `supabase link`, `supabase db push`, or any command with `--remote`: no hosted project is used during development.

| Command             | What it does                                                                                                        |
| ------------------- | ------------------------------------------------------------------------------------------------------------------- |
| `npm run db:start`  | Start the local stack (first run downloads about 5.5 GB of images and applies all migrations)                       |
| `npm run db:status` | Show local URLs (API `http://127.0.0.1:54321`, Studio `http://127.0.0.1:54323`, Mailpit `http://127.0.0.1:54324`)   |
| `npm run db:stop`   | Stop the stack (data is kept)                                                                                       |
| `npm run db:reset`  | **Erase the local database** and rebuild it from `supabase/migrations`, then load `supabase/seed.sql`               |
| `npm run db:test`   | Run the pgTAP security suite in `supabase/tests`: T1–T30 and T32–T34 (each file rolls back; no data is left behind) |
| `npm run db:types`  | Regenerate `src/lib/database.types.ts` from the local database (run after any approved migration)                   |

Configuration is in `supabase/config.jsonc` (Supabase CLI 3.x; older docs call it `config.toml`). Realtime, Edge Functions and analytics are turned off because the MVP does not use them (SDD §4).

## Project layout

See [`docs/README.md`](docs/README.md) for the full recommended structure. Code lives in `src/`, tests in `tests/unit` (Vitest) and `tests/e2e` (Playwright), and the database baseline in `supabase/migrations` (never edited).

## Run and demo the first vertical slice

The slice (UX flows F1, F2 and F3 from the book page) is: sign up → verify email → log in → profile (O1) → privacy (O2) → reading quiz (O3) → recommendations (D1) → book page (D2) → Save to Want to Read → write a review (H2) → Home feed (H1) → My profile (P1).

**Before the demo (about 5 minutes)**

1. Start Docker Desktop, then `npm run db:start`. A new database gets the migrations and the **DRAFT** seed (`supabase/seed.sql`: tags, quiz, 32 fixture books) automatically.
2. Make sure `.env.local` is filled in (see Setup).
3. `npm run build`, then `npm start` and open http://localhost:3000 (the production build is faster than `npm run dev`).
4. Open Mailpit at http://127.0.0.1:54324 in a second tab (local email catcher; no real email is sent).

**Demo script (about 7 minutes)**

1. **Landing (G1):** what Booked. is; the example recommendations are static.
2. **Sign up (G2):** email, password, a username (checked as you type: try one that is taken to show "Username taken"), display name, tick "I confirm I am 13 or older", **Create account** → "Check your email".
3. **Verify:** in Mailpit open "Confirm your email address" and click the link → Log in with "Your email is verified".
4. **Log in (G3)** → **Set up your profile (O1)**: display name is prefilled; add a bio → Continue.
5. **Privacy (O2):** Public is preselected; point out the "Good to know" copy → Continue.
6. **Reading quiz (O3):** try Continue with no genre to show "Choose at least one genre"; pick up to 3 genres (the rest disable) → Continue → Continue → **Submit**.
7. **Discover (D1):** up to 10 recommendations, each with "Because you like …"; scroll to **Browse** (all books A–Z, 24 per page) and use **Next page**.
8. **Book page (D2):** open any card: title, author, first published year, rating summary ("Fewer than 3 ratings" until a book has 3), description, reviews. **Save to Want to Read** → "Saved to Want to Read". Press the browser's Back button: Discover returns to the same page and scroll position.
9. **Write a review (H2):** on the book page select **Write a review**, pick stars (arrow keys work too), add text → **Publish** → "Review published", and the review is listed on the book page. Opening Write a review again shows "You've already reviewed this book".
10. **Home (H1):** select **Home**: your review appears in the feed. A rating-only review (no text) counts on the book page but never appears here.
11. **My profile (P1):** select **Profile**: name, @username, bio, quiz interests, the saved book under **Want to Read**, and your review under **Reviews**.
12. **Log out** → back on the landing page; opening `/home` now goes to Log in. Logging in again lands on Home.

Notes for the presenter:

- A saved book stays in "Recommended for you" until you press **Refresh** (recommendations are recalculated on Refresh, by design).
- Ratings and reviews come from other readers; a fresh database has none, so every book shows "Fewer than 3 ratings" and "No reviews yet". Reading updates (H3), the Post button with its book picker, other readers' profiles (P3), settings and password reset are not built yet (deferred, not removed): see `docs/traceability/RTM.md` §7. To show other readers in the feed, sign up a second account in a private window and review a book there.
- Each run of the demo needs a new email and username (they must be unique).

**Automated version:** `npx playwright test --project=chromium-desktop` runs the same flows, including reviews from three readers (one private) and the P1 read-back (needs the local stack running). Local Auth allows 30 sign-ups and log-ins per 5 minutes, so run one browser engine at a time.
