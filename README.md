# Booked.

A social book discovery web app (HCI student project). Next.js (App Router), React, TypeScript and Tailwind CSS, with Supabase (Auth, PostgreSQL with Row Level Security, Storage).

Start with [`CLAUDE.md`](CLAUDE.md) and [`docs/README.md`](docs/README.md). The source documents (PRD, SDD v1.5, UI/UX Design Handoff) are in [`docs/sources/`](docs/sources/).

## Requirements

- Node.js 24 (see `.nvmrc`) and npm
- Git
- Docker Desktop and the Supabase CLI (needed from FND-2 on, for the local database)

## Setup

```bash
npm install
npx playwright install    # one-time download of the Chromium, Firefox and WebKit test browsers
```

Environment variables go in `.env.local`, which Git ignores. Never commit real keys. (No variables are needed yet; Supabase settings are added in FND-2 and FND-4.)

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

Database commands (`supabase start`, `supabase db reset`, `supabase test db`) are set up in FND-2 and FND-3. Run them against the **local** stack only.

## Project layout

See [`docs/README.md`](docs/README.md) for the full recommended structure. Code lives in `src/`, tests in `tests/unit` (Vitest) and `tests/e2e` (Playwright), and the database baseline in `supabase/migrations` (never edited).
