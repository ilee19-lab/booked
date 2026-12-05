# CLAUDE.md · Booked.

Instructions for AI-assisted work in this repository. Read before every task.

## Project

Booked. is a social book discovery web app (HCI student project). Stack (fixed): Next.js App Router, React, TypeScript, Tailwind CSS, Supabase (Auth, PostgreSQL with RLS, Storage).

## Sources of truth (highest first)

1. SDD v1.5 (Final): architecture, database, security, business rules
2. `supabase/migrations/` (approved schema baseline: 9 files, plus migrations 10–12 for I-1, I-6 and F-1, pending real Supabase testing, and migration 13 for book cover fields, D10 narrowed)
3. `docs/ui-ux-spec.md`: screen behavior and states
4. `docs/specs/`: what to build, in order
5. `docs/decisions/OPEN-DECISIONS.md`: what is not decided

## Hard rules

- Work on **one task** from `docs/specs/00-implementation-sequence.md` at a time. Follow `docs/process/WORKFLOW.md`.
- **Never** edit existing migrations or create new ones without explicit owner approval.
- **Never** change RLS, grants, business rules, or add functionality not in a spec.
- **Never** finalize an item marked [Open], [Pending visual review], [Wireframing], or an I-number. Use the stated default only where the spec allows; otherwise stop and ask.
- P0 before P1. Messaging (P2) is out of scope. Open Library: covers only, for the 32 hand-checked seed books (D10 narrowed, `OPEN-DECISIONS.md` §6a), shown through `BookCover` and Next.js image handling; the placeholder stays the fallback. Any other Open Library code (search, catalog import, feed covers, page counts) waits for the full D10 test.
- Server code: `supabase.auth.getUser()` only; never `getSession()`.
- No service-role key in app code (exceptions only if approved: catalog import module; deletion module I-7).
- Validate every input with zod schemas from `src/lib/validation` that mirror DB limits.
- Profiles are written only through the allowlisted `updateProfile` action (display_name, bio, avatar_path, visibility). Never send `username` (I-6).
- The only guest-callable function is `is_username_available` (I-1). Add no other anon access.
- Render user text as plain text; no `dangerouslySetInnerHTML`.
- Privacy is enforced by the database. If data is missing, it is hidden on purpose: never widen a query to find it.
- Styling only through design tokens; visual design is provisional.
- Every change ships with tests listed in its spec; CI must be green.

## Commands (once FND tasks are done)

- `supabase start` · `supabase db reset` · `supabase test db`
- `npm run dev` · `npm run lint` · `npm run typecheck` · `npm test` · `npm run e2e`
- Regenerate types after any approved migration: `supabase gen types typescript --local > src/lib/database.types.ts`

## After each task

Update `docs/traceability/RTM.md` and add an entry to `docs/ai-log/AI-LOG.md`.
