# Booked.

Booked. is a social book discovery web application designed to help readers discover books, receive personalized recommendations, track their reading interests, and connect through reviews.

**Contents**

1. [Project Overview](#1-project-overview)
2. [Architecture Summary](#2-architecture-summary)
3. [AI Models and Tools Used](#3-ai-models-and-tools-used)
4. [AI Engineering Analysis](#4-ai-engineering-analysis)
5. [Engineering Reflection](#5-engineering-reflection)
6. [Supporting Documentation and Context Files](#6-supporting-documentation-and-context-files)
7. [Running the project locally](#running-the-project-locally): requirements, setup, commands, database, project layout, demo walkthrough, testing

---

## 1. Project Overview

**Name:** Booked.

**Purpose:** Many book apps feel like a store catalog or a reading log. Booked. aims to feel like a social app for readers instead. A short reading quiz shapes personalized recommendations, and each recommendation explains why it fits. Readers can also see what other readers think through reviews and a shared feed. Privacy matters: every profile can be public or private, and the database itself enforces what other people can see.

**Status:** a working MVP vertical slice that runs locally on Supabase. Not every P0 requirement is complete. The deferred items are listed below and in [`docs/traceability/RTM.md`](docs/traceability/RTM.md) §7.

### Implemented features

| Area                 | What works                                                                                                                                                                                       | Screens    |
| -------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ | ---------- |
| Accounts             | Sign up with a live username availability check and a 13+ age confirmation; email verification; log in and log out with one generic error message                                                | G1, G2, G3 |
| Onboarding           | Profile setup (display name, bio); public or private profile; reading quiz (10 questions in 3 groups, at least one genre, up to 3 genres)                                                        | O1, O2, O3 |
| Recommendations      | Up to 10 personalized picks, each explained with "Because you like …"; never padded with unrelated books; **Refresh**                                                                            | D1         |
| Discovery            | Catalog browse A–Z with book covers, 24 per page, Next / Previous with the position kept in the URL                                                                                              | D1         |
| Book page            | Title, author, first published year, rating summary (hidden until 3 ratings), description, reviews visible under privacy rules; **Save to Want to Read** that never overwrites an existing shelf | D2         |
| Reviews              | Keyboard-accessible 1–5 star rating, optional text up to 5,000 characters, one review per book                                                                                                   | H2         |
| Home feed            | Reviews and reading updates from readers the viewer is allowed to see, 20 per page with **Load more**                                                                                            | H1         |
| My profile           | Name, @username, bio, follower counts, quiz interests, Want to Read, own reviews and updates                                                                                                     | P1         |
| Security and privacy | Row Level Security on all 16 tables; 312 database security assertions (pgTAP)                                                                                                                    | —          |
| Accessibility        | Automated axe checks on every tested screen at phone, tablet and desktop widths                                                                                                                  | —          |

### Deferred features (still in scope, not removed)

These remain part of the approved requirements, and their specifications and decisions are kept in the documentation. They are deferred because of the course deadline, not cut from the product. Status is tracked in [`RTM.md`](docs/traceability/RTM.md) §7.

- Password reset (AUTH-1, P0; its design decisions are already approved)
- Posting reading updates, plus the **Post** action with its book picker (POST-3, POST-1)
- Other readers' profiles, following and follow requests, reader matching (PROF-2, social and matching specs)
- Editing your profile, settings, avatar upload (PROF-3, SET-1)
- Likes and comments in the feed
- Catalog import, page counts and search through Open Library, and covers on feed cards (conditional on the full D10 test). Real covers are shown for the 32 seed books (D10 narrowed by the owner, see [`OPEN-DECISIONS.md`](docs/decisions/OPEN-DECISIONS.md) §6a); other books use the placeholder cover
- Operations checks and a hosted deployment (OPS-1; Vercel is the approved host but was not set up)
- Messaging is P2 and outside the MVP

### Screenshots

Captured on the local build with a demo account. The image files are in [`screenshots/`](screenshots/).

| Sign up                                                                        | Reading quiz                                                              | Recommendations                                                                    |
| ------------------------------------------------------------------------------ | ------------------------------------------------------------------------- | ---------------------------------------------------------------------------------- |
| ![Sign-up form with the username marked available](screenshots/02-sign-up.png) | ![Reading quiz with three genres chosen](screenshots/06-reading-quiz.png) | ![Recommended for you cards with explanations](screenshots/07-recommendations.png) |

| Book page                                                                    | Write a review                                                                 | Home feed                                                             |
| ---------------------------------------------------------------------------- | ------------------------------------------------------------------------------ | --------------------------------------------------------------------- |
| ![Book page with rating summary and reviews](screenshots/09-book-detail.png) | ![Write a review with a star rating and text](screenshots/10-write-review.png) | ![Home feed showing a published review](screenshots/11-home-feed.png) |

| My profile                                                                 |
| -------------------------------------------------------------------------- |
| ![My profile with Want to Read and Reviews](screenshots/12-my-profile.png) |

More screens: [Landing](screenshots/01-landing.png) · [Email verified](screenshots/03-email-verified.png) · [Profile setup](screenshots/04-profile-setup.png) · [Privacy choice](screenshots/05-privacy.png) · [Catalog browse](screenshots/08-browse.png)

---

## 2. Architecture Summary

The full design is in the System Design Document v1.5 (Final) in [`docs/sources/`](docs/sources/), summarized for developers in [`docs/architecture/ARCHITECTURE.md`](docs/architecture/ARCHITECTURE.md).

### System architecture

```
Browser
  │  HTML pages + small interactive React components
  ▼
Next.js App Router (server)
  ├─ src/proxy.ts            refreshes the session cookie; sends guests to log in and new users to onboarding
  ├─ Server Components       read data for each page
  └─ Server Actions          check the user (getUser), validate input (zod), make one Supabase call
  │
  ▼
Supabase
  ├─ Auth                    accounts, email verification, session cookies (@supabase/ssr)
  ├─ PostgreSQL              16 tables; Row Level Security decides who can see or change every row;
  │                          SQL functions for the feed, quiz, recommendations, profile cards
  └─ Storage                 avatars bucket and policies (upload UI deferred)
```

The approved rule (SDD §8.1) is that authorization and data integrity live in SQL; everything else lives in TypeScript. The browser never receives more data than the database allows, so a mistake in a page cannot leak a private profile.

### Main technologies

| Layer          | Technology                                                                                                |
| -------------- | --------------------------------------------------------------------------------------------------------- |
| Frontend       | Next.js 16.5 (App Router, Turbopack), React 19.3, TypeScript 5.9, Tailwind CSS 4 with design tokens       |
| Backend        | Next.js Server Actions; zod 4 validation that mirrors database limits                                     |
| Data and auth  | Supabase: Auth, PostgreSQL 17 with Row Level Security, Storage; `@supabase/ssr` HTTP-only cookie sessions |
| Local database | Supabase CLI 3.5 in Docker; Mailpit catches verification emails                                           |
| Testing        | pgTAP (database security), Vitest + Testing Library (unit and component), Playwright + axe (end to end)   |
| Quality        | ESLint, Prettier, a custom forbidden-pattern scan (`scripts/check-forbidden.mjs`), GitHub Actions file    |

### Important design decisions

Decision IDs refer to the SDD decision register (D-numbers) and [`OPEN-DECISIONS.md`](docs/decisions/OPEN-DECISIONS.md) (I-numbers).

| Decision                                                                                                      | Why                                                                                               |
| ------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------- |
| Privacy is enforced by the database (RLS and SQL functions), not by page code                                 | One place to get it right; tested directly with 312 pgTAP assertions                              |
| 16-table MVP schema, simplified after a critical design review                                                | Supports every P0 requirement while staying manageable for one student developer                  |
| Server code uses `supabase.auth.getUser()` only, never `getSession()`; no service-role key in app code        | `getUser()` verifies the session with Supabase; the service key would bypass all privacy rules    |
| Username cannot change after sign-up (I-6, migration 11); profiles are written through one allowlisted action | Prevents impersonation and keeps links stable                                                     |
| Guests can call exactly one database function, `is_username_available` (I-1, migration 10)                    | Live availability check without exposing any user records                                         |
| Approved migrations are never edited; fixes come as new migrations (F-1, migration 12)                        | Keeps the history auditable; a bug found in migration 7 was fixed by migration 12                 |
| Recommendations: up to 10, explained by matching tags, never padded (D9, I-14)                                | Honest results; the explanation builds trust                                                      |
| Want to Read is insert-only and never overwrites Currently Reading or Read (I-2)                              | Saving a book can never erase reading progress                                                    |
| Book ratings hidden until a book has 3 ratings (D4a); rating-only reviews count but stay out of the feed      | Avoids misleading averages and empty feed cards                                                   |
| Keyset paging (browse 24 per page, feed 20 per page)                                                          | Stable pages without duplicates as new posts arrive                                               |
| Real covers only for the 32 hand-checked seed books (D10 narrowed, migration 13)                              | Served by the app server; other books keep the placeholder cover                                  |
| Local Supabase only during development; no remote project linked                                              | Protects real data; every reset and migration is reversible on the developer's machine            |
| Next.js 16 `src/proxy.ts` instead of `middleware.ts`                                                          | Next.js 16 renamed the file; recorded as an owner decision because the specs said `middleware.ts` |

---

## 3. AI Models and Tools Used

Four AI tools were used, each for a different phase. I made every product, architecture and security decision. The evidence column points to records in this repository; the three prompt collections are PDFs in [`screenshots/`](screenshots/).

| Tool                                   | Model / version                                                                                                                 | Role in the project                                                                                                                                                                                                                                                                                                                                                                                                                                      | Evidence                                                                                                                                                                         |
| -------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| **ChatGPT** (OpenAI)                   | Not recorded                                                                                                                    | Planning and project-guidance assistant across the whole lifecycle. Helped develop the concept, the project plan, the PRD (including my PRD updates), user personas and journey maps. Explained architecture options and trade-offs. Reviewed Claude's plans, reports and test results, and drafted and refined prompts for Claude. Helped troubleshoot, prioritize and manage the timeline. Checked proposed changes against the original requirements. | [ChatGPT prompts (PDF)](screenshots/ChatGPT%20Prompts.pdf): project plan, PRD, PRD update, personas and journeys, review of the Claude-written System Design Document v1.0       |
| **Claude** (Anthropic, claude.ai chat) | Claude Opus 5.5 for planning entries (recorded in [`AI-LOG.md`](docs/ai-log/AI-LOG.md)). Earlier design sessions: not recorded. | Architecture and design partner before coding. Proposed the system architecture and database design. Critiqued its own design and compared tech stacks. Wrote the System Design Document v1.0 → v1.5 and the UI/UX Design Handoff, and generated the 9 baseline migrations after schema sign-off. Wrote `docs/ui-ux-spec.md`, the implementation specs, RTM, test plan, security notes and `CLAUDE.md`. Also drafted migrations 10–12.                   | [Claude prompts (PDF)](screenshots/CLAUDE%20prompts.pdf) pp. 1–23; AI-LOG entries dated 2026-12-03                                                                               |
| **Lovable**                            | Not applicable / not recorded                                                                                                   | UI/UX prototyping only. Given the approved requirements and design direction (social-first, cover-led, responsive), it produced an information architecture, screen plan, user flows and a partial clickable prototype with mock data. No authentication, database or backend. The resulting "Lovable UI/UX design plan" was a visual reference and input to `ui-ux-spec.md`, at the lowest authority level.                                             | [Lovable prompts (PDF)](screenshots/Lovable%20Prompts.pdf); [`ui-ux-spec.md`](docs/ui-ux-spec.md) header ("design artifact only"); [`SOURCES-REVIEW.md`](docs/SOURCES-REVIEW.md) |
| **Claude Code** (Anthropic)            | Claude Opus 5.5, in the Claude desktop app (Code tab)                                                                           | Primary coding assistant. Scaffolded Next.js and the tooling. Set up local Supabase, ran the migrations and generated database types. Implemented every feature in the slice and wrote the pgTAP, unit and Playwright tests. Ran the checks, diagnosed failures, kept the RTM and AI log up to date, and prepared each commit for owner approval. Followed the LOOP workflow (Look, Orient, Operate, Prove).                                             | Every commit is co-authored by "Claude Opus 5.5" (`git log`); AI-LOG entries dated 2026-12-04; [Claude prompts (PDF)](screenshots/CLAUDE%20prompts.pdf) pp. 24–36                |

### How the tools worked together

```
ChatGPT ── project plan → PRD → personas & journeys
   │                                   │
   │ reviews and prompt drafting       ▼
   ├────────────────────────► Claude (chat) ── system architecture, critical review,
   │                                   │        SDD v1.0 → v1.5, schema sign-off, 9 migrations,
   │                                   │        UI/UX Design Handoff
   │                                   ▼
   │                           Lovable ── UI/UX plan and partial prototype (mock data)
   │                                   │
   │                                   ▼
   │                         Claude (chat) ── ui-ux-spec.md, implementation specs,
   │                                   │      RTM, test plan, CLAUDE.md
   │                                   ▼
   └── reviews reports ──────► Claude Code ── implementation, tests, verification, docs
                                       ▲
                                Owner approves every plan, decision and commit
```

- **Documents connected the tools.** Each tool received the previous tool's approved documents as its source of truth: the PRD went to Claude, the SDD and handoff went to Lovable, and all of them went to Claude Code through `docs/sources/`. The order of authority was written down (SDD > migrations > UX spec > specs; the Lovable plan is proposal-only), so a disagreement between tools had a defined winner.
- **ChatGPT acted as a second reviewer.** For example, the Claude-written SDD v1.0 was sent to ChatGPT for review before the approved decisions.
- **Decisions had IDs.** D1–D19 in the SDD, and I-1–I-15 and M-1, M-2, F-1 in `OPEN-DECISIONS.md`, so every tool and session referred to the same choices.

---

## 4. AI Engineering Analysis

### What the AI tools did well

- **Following a written process and staying traceable.** Claude Code worked one task at a time under LOOP and the 14 restrictions. It updated the RTM and AI log after each task, and kept deferred work listed instead of dropping it ([`AI-LOG.md`](docs/ai-log/AI-LOG.md), [`RTM.md`](docs/traceability/RTM.md)).
- **Testing its own work, including security.** The pgTAP suite was checked by planting five deliberate security regressions inside rolled-back transactions, for example public read access on posts. Each one made a test fail ([`AI-LOG.md`](docs/ai-log/AI-LOG.md), FND-3).
- **Finding real bugs through tests and walkthroughs.** Examples:
  - a book page that failed on every book because of an ambiguous database relationship;
  - Back after Save losing the scroll position;
  - WebKit clicks arriving before the page was ready;
  - the header overflowing at 320 px.

  All were found and fixed before commit ([`AI-PROCESS-SUMMARY.md`](docs/ai-log/AI-PROCESS-SUMMARY.md) §4).

- **Explaining trade-offs.** Claude was asked to justify each design decision against an alternative, to critique its own architecture, and to compare tech stacks ([Claude prompts](screenshots/CLAUDE%20prompts.pdf) pp. 2–3).
  ChatGPT and Claude was very helpful in the beggining for planning. ChatGPT helped the most for explainations.

### Where the AI tools struggled or failed

- **Security mistakes in AI-generated SQL**, found only through review and testing:
  - Migration 11 (username immutability) first missed a column-level permission, so usernames could still be changed. It was fixed in the revision after the review.
  - A case-sensitivity bug in the AI-generated baseline migration 7 (F-1) was found while revising migration 10. It was fixed by migration 12 ([`SECURITY.md`](docs/security/SECURITY.md) §5.2a).
- **Tests that passed for the wrong reason.** A pgTAP index test accepted a full table scan. It was tightened to require a real index lookup ([`AI-LOG.md`](docs/ai-log/AI-LOG.md), MIG-3).
- **Documentation drifting from reality.** The planning documents say "9 migrations", `config.toml` and `middleware.ts`. The project actually has 12 migrations, `config.jsonc` and `proxy.ts`. Each difference was reported rather than silently changed.
- **Placeholder content.** The quiz questions, tags and 32 fixture books are a DRAFT written by AI. They still need human content review.
- **Environment limits.** Firefox would not start on the development machine. Continuous integration could not run until the project was published to GitHub (its first run passed on 4 Dec 2026), and the hosted Supabase project was never tested.
- I treated the approved requirements as the source of truth. When Lovable's prototypes or ChatGPT's suggestions included ideas that didn't align with the project scope, I compared them against the PRD and design documents, clarified the requirements, and updated Claude's instructions. This helped prevent AI suggestions from unintentionally changing the project's direction.

### Trade-offs and challenges

- **Control vs. speed.** Stopping for approval after every task kept me in control, but it was slow. After realizing it was taking up too much time I switched to milestone-based approvals. Schema, security, destructive database actions and commits still needed explicit approval.
- **Scope vs. deadline.** When the deadline moved earlier, Reviews, Reading updates and the Social feed were deferred, not removed. Reviews and the feed were then built once the core journey passed verification.
- **AI-written tests checking AI-written code.** This risk is why the security suite was mutation-tested and I reviewed each migration and its test evidence before approving it.
- **Carrying context between tools** meant copying documents between ChatGPT, Claude, Lovable and Claude Code. Written source documents and decision IDs made this workable.

### Prompting strategies

What the prompt records show worked:

- **Role and phase framing**, for example "Act as a senior software architect…", combined with "Do not write application code yet". This kept each phase from jumping ahead.
- **An explicit source-of-truth order**, with "do not introduce features that conflict with the PRD".
- **Asking the AI to challenge its own design** (a critical design review with severity ratings), not only to defend it.
- **Requiring alternatives and trade-off tables** before accepting a recommendation.
- **"Do not silently make product decisions on my behalf"**, with every new item labelled Recommended rather than Approved.
- **Numbered decisions and restriction lists**, reused in every later prompt, such as the 14 implementation restrictions and LOOP.
- **Asking for a plan first and approving it before any files change** (Look and Orient, then Operate).

What did not work, or needed changing:

Some prompts were initially too broad, which led to lengthy responses, unnecessary suggestions, or features outside the approved scope. I learned to make prompts more specific by providing project context, clear requirements, constraints, and the exact task I wanted completed. I also started asking AI to explain its recommendations and break complex tasks into smaller steps. This made the responses more focused and useful.

---

## 5. Engineering Reflection

How I would have approached the project without AI:

Without AI, I would have needed to learn and research many of the technologies before I could begin building. I likely would have started with a much smaller application with basic book discovery and user profiles. Completing the same scope independently within the available time would have been difficult.

What AI helped me accomplish more effectively:

AI helped me move through planning, design, and development much faster. It helped turn my initial idea and PRD into detailed technical documentation, generate database migrations and security tests, and explain unfamiliar concepts like Supabase Row Level Security. It also helped me identify issues and verify functionality more efficiently.

What AI made more difficult or potentially worse:

One challenge was reviewing large amounts of AI-generated documentation and code that I did not write myself. I sometimes had difficulty understanding whether a technical decision was correct, especially with database security. Keeping ChatGPT, Lovable, and Claude aligned with the same requirements also required careful review and clear instructions.

What I learned about AI-assisted software engineering:

I learned that AI works best when it has clear requirements, project context, and constraints. Planning and documenting decisions before implementation helped prevent confusion and unnecessary changes. I also learned that AI-generated code still needs human review and thorough testing. In future projects, I would continue using multiple AI tools but be more intentional about verifying their work and understanding the code being produced.

---

## 6. Supporting Documentation and Context Files

All links below were checked against the repository.

| Document                            | Location                                                                                                                                 | Role in guiding the AI                                                                        |
| ----------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------- |
| AI working rules                    | [`CLAUDE.md`](CLAUDE.md)                                                                                                                 | Read by Claude Code before every task: sources of truth, hard rules, commands                 |
| Product Requirements Document       | [`docs/sources/PRD.pdf`](docs/sources/PRD.pdf)                                                                                           | Original requirements (amended by SDD §3)                                                     |
| System Design Document v1.5 (Final) | [`docs/sources/`](docs/sources/) ("Booked. – System Design Document v1.5 (Final).md")                                                    | Highest authority: architecture, database, security, business rules, decision register D1–D19 |
| UI/UX Design Handoff                | [`docs/sources/`](docs/sources/) ("Booked. – UI UX Design Handoff.md")                                                                   | Screens, flows, states and design constraints handed to UI/UX design                          |
| User stories and personas           | [`docs/sources/User Stories_Personas.md`](docs/sources/User%20Stories_Personas.md)                                                       | User personas and journey maps from the user-research phase                                   |
| UI/UX specification                 | [`docs/ui-ux-spec.md`](docs/ui-ux-spec.md)                                                                                               | Screen-by-screen behavior; combines the handoff with the Lovable plan                         |
| Architecture overview               | [`docs/architecture/ARCHITECTURE.md`](docs/architecture/ARCHITECTURE.md)                                                                 | Developer summary of SDD §4–§5                                                                |
| Security and privacy notes          | [`docs/security/SECURITY.md`](docs/security/SECURITY.md)                                                                                 | Privacy matrix, threats and controls, migration 10–12 permission review                       |
| Source review                       | [`docs/SOURCES-REVIEW.md`](docs/SOURCES-REVIEW.md)                                                                                       | Contradictions and gaps found across sources, and the authority rule                          |
| Decisions register                  | [`docs/decisions/OPEN-DECISIONS.md`](docs/decisions/OPEN-DECISIONS.md)                                                                   | Owner rulings I-1–I-15; what is still open                                                    |
| SDD amendment (M-1, M-2)            | [`docs/decisions/SDD-AMENDMENT-M1-M2.md`](docs/decisions/SDD-AMENDMENT-M1-M2.md)                                                         | Amendment for migrations 10 and 11                                                            |
| Implementation specs and sequence   | [`docs/specs/`](docs/specs/) ([`00-implementation-sequence.md`](docs/specs/00-implementation-sequence.md))                               | What to build, in what order, with acceptance criteria                                        |
| Requirements traceability matrix    | [`docs/traceability/RTM.md`](docs/traceability/RTM.md)                                                                                   | Requirement → task → test → status; deferred list (§7)                                        |
| Test plan                           | [`docs/testing/TEST-PLAN.md`](docs/testing/TEST-PLAN.md)                                                                                 | Test strategy                                                                                 |
| Migration test instructions         | [`docs/testing/DB-MIGRATION-TEST-INSTRUCTIONS.md`](docs/testing/DB-MIGRATION-TEST-INSTRUCTIONS.md)                                       | How migrations 10–12 were verified                                                            |
| Development workflow                | [`docs/process/WORKFLOW.md`](docs/process/WORKFLOW.md)                                                                                   | The per-task process                                                                          |
| AI prompt and iteration log         | [`docs/ai-log/AI-LOG.md`](docs/ai-log/AI-LOG.md)                                                                                         | One entry per significant AI interaction: what was accepted, changed or rejected              |
| AI process summary                  | [`docs/ai-log/AI-PROCESS-SUMMARY.md`](docs/ai-log/AI-PROCESS-SUMMARY.md)                                                                 | Narrative of the AI-assisted process and final test evidence                                  |
| Prompt collections                  | [Claude](screenshots/CLAUDE%20prompts.pdf) · [ChatGPT](screenshots/ChatGPT%20Prompts.pdf) · [Lovable](screenshots/Lovable%20Prompts.pdf) | My actual prompts to each tool                                                                |
| Documentation map                   | [`docs/README.md`](docs/README.md)                                                                                                       | Folder structure and where each document lives                                                |
| Database migrations and tests       | [`supabase/migrations/`](supabase/migrations/), [`supabase/tests/`](supabase/tests/)                                                     | Approved schema baseline (12 migrations) and pgTAP suite                                      |

---

## Running the project locally

### Requirements

- Node.js 24 (see `.nvmrc`) and npm
- Git
- Docker Desktop and the Supabase CLI 3.5 or later (for the local database)

### Setup

```bash
npm install
npx playwright install    # one-time download of the Chromium, Firefox and WebKit test browsers
```

Environment variables go in `.env.local`, which Git ignores. Never commit real keys. Copy `.env.example` to `.env.local`, then fill in the local values printed by `npm run db:status` (`API_URL` → `NEXT_PUBLIC_SUPABASE_URL`, publishable key → `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY`). These are local-only development values.

### Commands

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

### Local database (Supabase)

Everything runs on your machine in Docker. **Never** run `supabase link`, `supabase db push`, or any command with `--remote`: no hosted project is used during development.

| Command             | What it does                                                                                                        |
| ------------------- | ------------------------------------------------------------------------------------------------------------------- |
| `npm run db:start`  | Start the local stack (first run downloads about 5.5 GB of images and applies all migrations)                       |
| `npm run db:status` | Show local URLs (API `http://127.0.0.1:54321`, Studio `http://127.0.0.1:54323`, Mailpit `http://127.0.0.1:54324`)   |
| `npm run db:stop`   | Stop the stack (data is kept)                                                                                       |
| `npm run db:reset`  | **Erase the local database** and rebuild it from `supabase/migrations`, then load `supabase/seed.sql`               |
| `npm run db:test`   | Run the pgTAP security suite in `supabase/tests`: T1–T30 and T32–T35 (each file rolls back; no data is left behind) |
| `npm run db:types`  | Regenerate `src/lib/database.types.ts` from the local database (run after any approved migration)                   |

Configuration is in `supabase/config.jsonc` (Supabase CLI 3.x; older docs call it `config.toml`). Realtime, Edge Functions and analytics are turned off because the MVP does not use them (SDD §4).

### Project layout

See [`docs/README.md`](docs/README.md) for the full recommended structure. Code lives in `src/`, tests in `tests/unit` (Vitest) and `tests/e2e` (Playwright), and the database baseline in `supabase/migrations` (never edited).

### Run and demo the first vertical slice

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

### Testing and verification results

Latest runs on 4 Dec 2026, after the landing-page covers (commit `4c8e8ef`), on the local Supabase stack (details in [`AI-PROCESS-SUMMARY.md`](docs/ai-log/AI-PROCESS-SUMMARY.md) §6 and [`RTM.md`](docs/traceability/RTM.md) §6–7):

| Check                                                                                         | Result                                                                                                                                                                                                                                                           |
| --------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `npm run verify` (types, lint, format, unit and component tests, scan, build)                 | 93/93 tests pass; build OK                                                                                                                                                                                                                                       |
| `npm run db:test` (pgTAP T1–T30, T32–T35)                                                     | 312 assertions, 0 failing (3 skipped as deferred); no database change since, and CI re-ran them on `4c8e8ef`                                                                                                                                                     |
| Playwright + axe, Chromium and WebKit at 375 / 768 / 1440 px                                  | Chromium: 20 passed, 4 skipped by design. WebKit: 2 of 4 full runs had timing failures (a slow log-in, a page title loading late) on pages without covers; every failing test passed when re-run alone. Known issue, see [`RTM.md`](docs/traceability/RTM.md) §7 |
| GitHub Actions CI (latest run, commit `4c8e8ef`): verify, pgTAP, Playwright + axe on Chromium | All 3 jobs passed ([run 47466950696](https://github.com/ilee19-lab/booked/actions/runs/47466950696)); first run on `d82d17e` also passed ([run 47439872717](https://github.com/ilee19-lab/booked/actions/runs/47439872717))                                      |
| Serious or critical accessibility issues                                                      | 0                                                                                                                                                                                                                                                                |

Not run: Firefox (does not start on the development machine), hosted Supabase (not approved).
