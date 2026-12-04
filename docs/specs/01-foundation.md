# Spec 01 · Project Foundation and Application Setup

| | |
|---|---|
| **Priority** | P0 |
| **Build order** | 1 (no prerequisites) |
| **Requirement area** | FND |
| **Status** | Ready for approval. Hosting (Vercel) and tooling (Vitest, Playwright, axe, pgTAP) approved 3 Dec 2026 (I-11, I-12). |

## 1. Purpose and scope

Set up the repository, local Supabase stack, the approved migrations, the Next.js App Router shell, Supabase clients, route protection, the design-token layer, the app frame and navigation, shared components, fixture data, and CI. After this spec, every later spec can add features without touching infrastructure.

**In scope:** project scaffolding; applying the 9 existing migrations unchanged; generated database types; server and browser Supabase clients via `@supabase/ssr`; middleware that refreshes the session and redirects guests; the layout frame (guest, onboarding, signed-in); provisional tokens; shared UI primitives (UX §4.7–4.9); fixture seed for development and test; CI running type check, lint, unit tests, and pgTAP.

## 2. Requirements and user stories

| ID | Requirement | Source |
|---|---|---|
| REQ-FND-01 | Schema changes only through migrations in Git; the 9 approved migrations are applied as-is | SDD §8.1 |
| REQ-FND-02 | Generated TypeScript types from the local database | SDD §8.1 |
| REQ-FND-03 | Server code identifies users only with `getUser()`; sessions in HTTP-only cookies | SDD §6.1, NFR-006 |
| REQ-FND-04 | Guests are redirected from app routes | FR-004, D17 |
| REQ-FND-05 | Consistent navigation labels on every main page | NFR-001 |
| REQ-FND-06 | Mobile, tablet, and desktop layouts | NFR-002 |
| REQ-FND-07 | Functionality organized into logical modules | NFR-010 |
| REQ-FND-08 | The service-role key exists only in the catalog module's server environment | SDD §8.1 |
| REQ-FND-09 | Messaging excluded; Matching hidden until P1 ships | PRD FR-037 (P2), UX §1.2 |

User stories: none directly; enables all.

## 3. Screens and flows

- App frames for the three areas in UX §1.1: guest header, onboarding step header, signed-in navigation (sidebar, rail, bottom bar, top app bar).
- Navigation items: Home, Discover, Profile; the **Post** action (behavior built in spec 06). Matching not shown in P0 builds. Messages not shown (UX #3, wireframing).
- Skip-to-content link on every page.

## 4. Functional rules

- **[Approved]** Do not edit the 9 migrations. Any schema need → stop and raise an issue.
- **[Approved]** Route groups: `(guest)`, `(onboarding)`, `(app)`. Middleware:
  - No user → any `(app)` or `(onboarding)` route redirects to G3.
  - User with `onboarding_completed_at` null → `(app)` routes redirect to the onboarding step.
  - User with onboarding complete → `(onboarding)` routes redirect to H1.
- **[Approved]** Fixture books are test data seeded only in local and test environments (`supabase/seed.sql` or a test-only seed script). They are **not** the starter catalog import and never run against production.
- **[Pending visual review]** Breakpoints (UX #2) and tokens (UX #1): implement as Tailwind theme values in one place so they can change without touching components.

## 5. Interactions and validation

- Shared form primitives: visible labels, helper text, inline errors tied with `aria-describedby`, counters, disabled-while-submitting buttons, input kept after failure (UX §4.7).
- Shared zod schemas mirror database limits (UX §2.3) in one module so every spec uses the same rules.
- One error-mapping helper turns Postgres error codes and Supabase Auth errors into user messages (codes: `23505` unique, `23514` check, `42501` permission).

## 6. Tables and approved SQL functions

All 16 tables and 12 SQL functions exist after migration. This spec uses none directly except reading `profiles.onboarding_completed_at` in middleware.

## 7. Auth, authorization, and RLS

- RLS is already enabled on every table by the migrations. No policy changes.
- `anon` has no table access (D17). The guest landing page is static.
- Service-role key: not present in the app environment at all in P0, unless the catalog import module is built (after D10).

## 8. States

Shared components for skeleton, empty state, error banner with Retry, inline error, toast or status message, notice, and confirmation dialog (UX §4.9). Each later spec wires its own copy.

## 9. Accessibility and responsive

- NFR-001–004: keyboard operation, accessible names, contrast via tokens, consistent labels.
- `aria-current` plus a non-color indicator on the current navigation item.
- Touch targets ≥ 44 × 44 px (design plan); reflow at 320 px and 200 % zoom.
- Reduced motion respected in shared transitions.
- Navigation switches by breakpoint; mobile keyboard and navigation never cover primary actions.

## 10. Dependencies

- Hosting and tooling decided (I-11, I-12).
- M-1 and M-2 are not needed for FND tasks; once approved they are applied like any migration (after the 9 baseline files).
- Draft quiz content and draft tags for the fixture seed (external dependency; drafts allowed).

## 11. Acceptance criteria

- **Given** a fresh clone, **when** the developer runs the documented setup, **then** the local Supabase stack starts and all 9 migrations apply with no errors and no edits.
- **Given** the local database, **when** types are generated, **then** the app compiles with them and no hand-written table types exist.
- **Given** a guest, **when** they request any `(app)` route, **then** they are redirected to G3 and no app data is fetched.
- **Given** a signed-in user who has not submitted the quiz, **when** they request H1, **then** they are redirected to the onboarding step.
- **Given** any server handler, **when** code is reviewed or searched, **then** `getSession()` is never used on the server and the service-role key is not referenced.
- **Given** mobile, tablet, and desktop widths, **when** the signed-in frame renders, **then** the bottom bar, rail, or sidebar appears with the same labels, and Messages and Matching are absent.
- **Given** a pull request, **when** CI runs, **then** type check, lint, unit tests, and the pgTAP suite (T1–T30 as migrated) all run and must pass.

## 12. Tests

- **Automated:** Vitest configured for unit and component tests (Testing Library, jsdom); Playwright configured for Chromium, Firefox, WebKit at three viewports with `@axe-core/playwright`; pgTAP T1–T30 ported into CI (the suite already verified at migration time); middleware unit tests for the three redirect rules; a static check that fails on `getSession(` in server code and on `SUPABASE_SERVICE_ROLE_KEY` outside the allowed module path.
- **Manual:** keyboard walk through the frame; resize through the three breakpoints; screen reader reads navigation names and current page.

## 13. Exclusions

No feature screens; no catalog import; no Open Library code; no messaging; no notifications; no analytics; no new migrations.
