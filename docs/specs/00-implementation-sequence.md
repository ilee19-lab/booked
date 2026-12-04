# Implementation Sequence and Dependencies

P0 before P1, always. A task starts only when everything in its "Needs" column is done or decided. Task IDs are referenced by the specs and the RTM.

## 1. Dependency graph (specs)

```
01 Foundation
 M-1, M-2 migrations (after owner review)
 └─ 02 Auth + onboarding (O1, O2)
     ├─ 03 Profiles + privacy (P1–P3)
     └─ 04 Quiz (O3)
         └─ 05 Discovery + recommendations (D1, D2)   ← first vertical slice complete
             └─ 06 Reviews + reading updates (Post, H2, H3)
                 └─ 07 Feed (H1)
09 S1 Settings (needs 03)
                     └─ 10 P0 release slice (integration, security, deploy)
                         ├─ 08 Matching + follows (P1; needs D19 migration approval)
                         ├─ 09 P1 items (needs I-4, I-5, I-7)
                         └─ 07 P1 likes + comments
                             └─ 10 P1 release slice
```

## 1a. Owner direction (3 Dec 2026, 22:57 ET): what may proceed while migrations 10–12 await testing

- **May proceed now (independent of migrations 10–12):** FND-1 to FND-6 and AUTH-1 (G1 landing, G3 log in, log out, password reset). Local development applies all migrations to the **local** stack only; nothing is applied to the remote project.
- **Must wait for approved, tested migrations:** AUTH-2 (sign-up with live username check, needs MIG-1), AUTH-3 and PROF-3 (profile editing, need MIG-2), PROF-2 (needs MIG-3), and anything that depends on them.

## 2. P0 task sequence

| # | Task | Spec | Needs | Output |
|---|---|---|---|---|
| FND-1 | Scaffold Next.js + TypeScript + Tailwind; lint and format; Vitest, Playwright, axe; Vercel project | 01 | — | Repo builds |
| FND-2 | Supabase CLI local stack; apply 9 migrations unchanged; generate types | 01 | FND-1 | Typed DB |
| FND-3 | Port pgTAP T1–T30 into CI | 01 | FND-2 | Green security suite |
| FND-4 | Supabase server/browser clients; middleware (session refresh, guest and onboarding redirects) | 01 | FND-2 | Protected routes |
| FND-5 | Provisional tokens; app frames; navigation by breakpoint; shared form and status components | 01 | FND-1 | UI kit |
| FND-6 | Fixture seed: draft tags, draft quiz (D8 shape), tagged fixture books, seed users A–E | 01 | FND-2; draft content | Local data |
| MIG-1 | Apply migration 10 (M-1) locally and run T32 under real pgTAP (`supabase test db`) | 02 | Final owner review; FND-3 | Generated 3 Dec |
| MIG-2 | Apply migration 11 (M-2) and run T33 under real pgTAP | 03 | Final owner review; FND-3 | Generated 3 Dec |
| MIG-3 | Apply migration 12 (F-1) and run T34 under real pgTAP | 03 | Final owner review; FND-3 | Generated 3 Dec |
| AUTH-1 | G1 static landing; G3 login, logout, reset | 02 | FND-4, FND-5 | — |
| AUTH-2 | G2 sign-up with metadata, 13+, username rules, live availability check | 02 | MIG-1 | — |
| AUTH-3 | O1 profile setup with avatar upload (metadata stripped); allowlisted `updateProfile` action | 02 | AUTH-2, MIG-2 | — |
| AUTH-4 | O2 privacy choice | 02 | AUTH-3 | — |
| QUIZ-1 | O3 quiz UI, client validation, `submit_quiz`, redirect to D1 | 04 | AUTH-4, FND-6 | Onboarding complete |
| DISC-1 | D1 recommendations (up to 10, never padded) with explanations; refresh | 05 | QUIZ-1 | — |
| DISC-2 | D1 catalog browse (I-3 order), placeholder covers | 05 | FND-6 | — |
| DISC-3 | D2 detail: info, rating summary, actions | 05 | DISC-2 | — |
| DISC-4 | D2 reviews list (UX #8 default behind a variant) | 05 | DISC-3 | — |
| DISC-5 | Save to Want to Read (insert only; existing status shown, never overwritten) | 05 | DISC-3 | **First vertical slice done** |
| PROF-1 | P1 own profile: header, Want to Read, sections | 03 | DISC-5 | — |
| PROF-2 | P3 variants (public, locked, not found) | 03 | PROF-1, MIG-3 | — |
| PROF-3 | P2 edit display name, bio, avatar (no username, no interests) | 03 | PROF-1, MIG-2 | — |
| POST-1 | Post action with two options | 06 | FND-5 | — |
| POST-2 | H2 write review incl. existing-review state; book picker (shelf + browse) | 06 | DISC-2, DISC-3 | — |
| POST-3 | H3 reading update incl. re-read preview; same picker | 06 | POST-2 | — |
| FEED-1 | H1 feed, cards, Load more, empty state | 07 | POST-2, POST-3 | — |
| SET-1 | S1 privacy change dialog (no follow-request sentence in P0); log out | 09 | PROF-2 | — |
| OPS-1 | Integration: Playwright F1–F4, F8; axe on 15 P0 screens | 10 | All above | — |
| OPS-2 | Responsive and accessibility manual passes; persona walkthroughs | 10 | OPS-1 | — |
| OPS-3 | Performance check (LCP), Security Advisor, preview and production deploy | 10 | OPS-2 | **P0 release** |

## 3. P1 task sequence (only after P0 release)

| # | Task | Spec | Needs |
|---|---|---|---|
| SOC-1 | Follow, request, accept, decline; P3 Requested | 08 | D19 migration approved and applied |
| SOC-2 | P4 lists, P5 requests | 08 | SOC-1 |
| SOC-3 | M1 matching; show Matching nav | 08 | SOC-1 |
| SOC-4 | Enable the S1 follow-request sentence (I-9) | 08/09 | SOC-1 |
| FEED-2 | Likes | 07 | I-4 |
| FEED-3 | H4 comments | 07 | FEED-2 |
| SET-2 | Block from P3; S2 blocked list; unblock | 09 | SOC-1 |
| SET-3 | Shelf organization views and status changes | 09 | — |
| POST-4 | Edit and delete own reviews | 06 | — |
| QUIZ-2 | Retake quiz; manual interest editing (P1 per I-8) | 04 | — |
| DISC-6 | D3 search (local; external results only after D10) | 05 | D10 for external |
| SET-4 | Rate limits | 09 | I-4 |
| SET-5 | S3 delete account | 09 | I-5, I-7; T31 |
| OPS-4 | P1 release slice | 10 | All P1 |

## 4. Gated content track (parallel, not code)

D10 test → (pass) → owner approves D10 follow-up migration → T30 rehearsal → starter catalog import → real covers in UI. Quiz questions and tag vocabulary feed D10 title selection and replace the draft fixtures.
