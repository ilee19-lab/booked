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

The slice is: sign up → verify email → log in → profile (O1) → privacy (O2) → reading quiz (O3) → recommendations (D1).

1. Start Docker Desktop, then `npm run db:start`. A new database gets the migrations and the **DRAFT** seed (`supabase/seed.sql`: tags, quiz, 32 fixture books) automatically.
2. Make sure `.env.local` is filled in (see Setup).
3. `npm run dev` and open http://localhost:3000.
4. **Sign up**, choose a username (it is checked as you type), tick "I confirm I am 13 or older", and create the account.
5. Open **Mailpit** at http://127.0.0.1:54324 (local email catcher; no real email is sent), open "Confirm your email address", and click the link. You return to Log in with a "verified" message.
6. Log in → set up your profile → choose Public or Private → answer the quiz (the genre question is required) → **Submit**. You land on Discover with up to 10 recommendations, each with "Because you like …".

Automated version of the same demo: `npx playwright test --project=chromium-desktop` (needs the local stack running). What is not built yet is listed in `docs/traceability/RTM.md` §7.
