# Booked. Implementation Specification Package

| | |
|---|---|
| **Status** | Implementation-ready for P0; P1 specified for planning. 3 December 2026. |
| **Purpose** | Defines exactly what to build, in what order, how each feature behaves, and how it is tested. Written for spec-driven development with Claude as the implementing engineer. |
| **Authority (highest first)** | 1. System Design Document v1.5 (Final) (**SDD**), including the §3 PRD amendments and the §15.2 rulings · 2. Generated migrations in `supabase/migrations/` (the approved schema baseline) · 3. `docs/ui-ux-spec.md` v1.2 (**UX**) · 4. UI/UX Design Handoff · 5. PRD draft, where not amended · 6. Project plan · 7. The Lovable UI/UX design plan (design proposals only) |

---

## 1. Rules for the implementing engineer

1. **Build one spec at a time, in the order in §3.** Within a spec, complete its tasks in order.
2. **Do not change approved business rules, the schema, or RLS.** If a spec seems to need a change, stop and raise it as an issue (§5). Migrations beyond the 9 generated files need explicit owner approval (migrations 10–12, for M-1, M-2 and F-1, are generated and pending real Supabase testing).
3. **No new product functionality.** Anything not traceable to a requirement ID in these specs is out of scope.
4. **The database enforces privacy, not the UI.** Never work around a missing row by widening a query or using the service role. The service role is allowed only where a spec says so: the catalog import module, and P1 account deletion.
5. **Every server-side handler** (Server Action or Route Handler):
   - Identifies the user with `supabase.auth.getUser()`, never `getSession()`.
   - Validates input with zod schemas that mirror the database limits.
   - Maps database errors to the user-facing messages in the specs.
6. **Render user text as plain text.** No `dangerouslySetInnerHTML`.
7. **Design tokens are provisional.** Visual decisions are pending review (UX §11.2), so implement through tokens and component variants that can be re-themed without structural change.
8. **A spec is done only when** its acceptance criteria pass and its listed tests run in CI.

## 2. Conventions

- **Requirement IDs:** `REQ-<AREA>-<NN>`. Areas: FND, AUTH, PROF, QUIZ, DISC, POST, FEED, SOC, SET, OPS.
- **Traceability IDs:**
  - FR and US: PRD numbering, plus the SDD §3 amendments FR-039 to FR-045, FR-020a, US-008a/b, and US-013 to US-017.
  - D and R: SDD decisions and rulings.
  - A–G: the SDD §15.2 rulings.
  - T1–T31: SDD security and behavior tests.
- **Screen and flow IDs:** G, O, H, D, P, S, M screens and F1–F11 flows, as defined in UX.
- **Status labels:**
  - **[Approved]**: an approved requirement.
  - **[Pending visual review]** and **[Wireframing]**: design details (UX §11).
  - **[External dependency]**.
  - **[Open issue]**: a technical gap that needs a decision (§5).

## 3. Feature specifications and build order

| Order | Spec | Priority | Gate to start |
|---|---|---|---|
| 1 | [01 · Project foundation and application setup](01-foundation.md) | P0 | — |
| 2 | [02 · Authentication and onboarding](02-auth-onboarding.md) | P0 | 01 |
| 3 | [03 · Profiles and privacy](03-profiles-privacy.md) | P0 | 02 |
| 4 | [04 · Reading preferences and quiz](04-quiz-preferences.md) | P0 (interest editing P1) | 02; draft quiz content |
| 5 | [05 · Book discovery and recommendations](05-discovery-recommendations.md) | P0 (search P1) | 04; fixture books |
| 6 | [06 · Reviews and reading updates](06-reviews-updates.md) | P0 (editing P1) | 05 |
| 7 | [07 · Social feed and interactions](07-feed-interactions.md) | P0 feed; P1 likes and comments | 06 |
| 8 | [10 · Integration, security, testing, deployment](10-integration-security-testing.md), **P0 release slice** | P0 | 01–07 P0 complete |
| 9 | [08 · Reader matching and follow relationships](08-matching-follows.md) | P1 | P0 release; D19 follow-up migration approved |
| 10 | [09 · Settings, account management, remaining P1](09-settings-account-p1.md) | P0 settings; the rest P1 | 03 (settings); P1 items per spec |
| 11 | 10 · P1 release slice | P1 | 08, 09 |

**First vertical slice (SDD §8 guardrail 6):** sign-up → profile → quiz → recommendations, which crosses 02, 03, 04, and 05. Build it end to end before widening any feature.

**Milestones (project plan, weeks 4–10, mapped to specs):**

| Plan phase | Specs |
|---|---|
| Week 4: architecture and setup | 01 |
| Weeks 5–6: core features | 02, 03, 04, 05 |
| Weeks 7–8: social features | 06, 07; then P1 items from 08 and 09 as time permits |
| Week 9: testing | 10 |
| Week 10: deployment | 10 |

## 4. Global gates and conditions

| Gate | Blocks | Status |
|---|---|---|
| **D10 Open Library test** passes (correct, human-verified work for at least 45 of 50 titles; cover for at least 40 of 50) | The 4 Open Library columns on `books`, real covers, the production starter catalog | **Conditional**, test not yet run |
| **T30 merge rehearsal** passes | The starter catalog import | Not yet run |
| **Follow-up migration: D19** `accept_pending_on_public` | Shipping follow requests (spec 08) | Specified (SDD §13.3), **not generated**; needs approval |
| **Follow-up migration: D10 fields**, plus the cover field in `get_feed` | Covers in the UI | After D10 passes; needs approval |
| **Migration 10 (M-1)** `is_username_available` (I-1) | AUTH-2 | Generated; T32 passes locally; **final owner review** |
| **Migration 11 (M-2)** username immutable (I-6) | AUTH-3, PROF-3, SET-1 | Generated; T33 passes locally; **final owner review** |
| **Migration 12 (F-1)** citext username lookups | PROF-2, SOC-2 | Generated; T34 passes locally; **final owner review** |
| **Real `supabase test db` run** of migrations 10–12 | Final approval of 10–12 and every task above that depends on them | Not yet run (see `docs/testing/DB-MIGRATION-TEST-INSTRUCTIONS.md`) |
| Quiz questions and tag vocabulary | O3 final content, the D10 title selection | **[External dependency]**; use drafts in development |
| Visual review (UX §11.2) | Final styling only | Build with provisional tokens |

**P0 critical path:**
- The P0 features (browse, recommendations, reviews) need books.
- In development and testing, use **fixture books** seeded locally. A fixture seed is test data, not the starter catalog import.
- A production P0 launch with real content needs **D10 → starter catalog import (after T30)**.

## 5. Implementation decisions

All eight P0-blocking issues were decided by the owner on 3 December 2026; the records (decision, rationale, affected requirements and specs, implications, migration) are in [`../decisions/OPEN-DECISIONS.md`](../decisions/OPEN-DECISIONS.md) §1.

| ID | Decision (short) | Spec · task | Migration |
|---|---|---|---|
| I-1 | Live username check via narrow DB function `is_username_available` | 02 · AUTH-2 | **M-1** |
| I-2 | Save to Want to Read never overwrites; show existing status | 05 · DISC-5 | No |
| I-6 | No username editing; allowlisted update action; DB enforcement | 03 · PROF-3 (also AUTH-3, SET-1) | **M-2** |
| I-8 | Interests editing and quiz retake stay P1 | 03, 04 | No |
| I-9 | Hide the follow-request sentence on S1 until P1 | 09 · SET-1 | No |
| I-11 / I-12 | Vercel; Vitest, Playwright, axe | 01, 10 | No |
| I-14 | Up to 10 recommendations; never padded | 05 · DISC-1 | No |
| I-15 | Post picker = shelf books + P0 catalog browse; no search | 06 · POST-2/3 | No |

Still open: P1-only I-4, I-5, I-7; technical defaults I-3, I-10, I-13; design items in UX §11.

The task sequence and dependency graph are in [`00-implementation-sequence.md`](00-implementation-sequence.md).

## 6. Global definition of done (every spec)

- Every acceptance criterion in the spec passes.
- Its tests are in CI:
  - pgTAP for database rules.
  - Unit tests for validation and mapping.
  - Playwright for flows, where listed.
- No TypeScript errors; lint clean.
- Accessibility checks for its screens: keyboard walkthrough; automated axe with no serious or critical issues.
- Verified at mobile, tablet, and desktop widths.
- Loading, empty, success, and error states implemented as specified.
- No service-role use outside the allowed modules; no `getSession()` on the server.
- Supabase Security Advisor shows no new findings.
