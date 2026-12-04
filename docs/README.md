# Booked. Documentation Map and Folder Structure

## Recommended repository structure

```
booked/
├── CLAUDE.md                      AI working rules (read first)
├── README.md                      Setup and run instructions (written in FND-1)
├── docs/
│   ├── README.md                  This file
│   ├── SOURCES-REVIEW.md          Contradictions, gaps, dependencies across sources
│   ├── ui-ux-spec.md              UI/UX specification v1.2
│   ├── architecture/ARCHITECTURE.md
│   ├── security/SECURITY.md
│   ├── specs/
│   │   ├── README.md              Package rules, conventions, gates
│   │   ├── 00-implementation-sequence.md
│   │   └── 01–10 feature specs
│   ├── decisions/OPEN-DECISIONS.md
│   ├── decisions/SDD-AMENDMENT-M1-M2.md
│   ├── sources/                   Unmodified copies: PRD.pdf, SDD v1.5 (Final), UI/UX Design Handoff
│   ├── testing/TEST-PLAN.md
│   ├── traceability/RTM.md
│   ├── process/WORKFLOW.md
│   └── ai-log/AI-LOG.md
├── supabase/
│   ├── config.toml
│   ├── migrations/                9 baseline + 10–12 (I-1, I-6, F-1); never edit applied files
│   ├── seed.sql                   Fixture data, local and test only
│   └── tests/                     pgTAP T1–T30 (to port), 032–034 (T32–T34)
├── src/
│   ├── app/
│   │   ├── (guest)/               G1, G2, G3
│   │   ├── (onboarding)/          O1, O2, O3
│   │   └── (app)/                 home, discover, books/[id], profile, u/[username], settings
│   ├── components/ui/             Tokens-driven primitives (forms, cards, status)
│   ├── features/                  auth, profiles, quiz, discovery, posts, feed, social, settings
│   │   └── <area>/                actions.ts · queries.ts · schemas.ts · components/
│   ├── lib/                       supabase clients, validation, error mapping, database.types.ts
│   └── middleware.ts
├── tests/
│   ├── unit/
│   └── e2e/                       Playwright flows F1–F11
└── .github/workflows/ci.yml
```

The source tree is a recommendation for FND-1; it adds no functionality. Folder names under `src/features` match the spec areas so each spec's code stays in one place (NFR-010).

## Reading order for a new contributor

CLAUDE.md → SOURCES-REVIEW → specs/README → 00-implementation-sequence → the spec you are working on → ui-ux-spec sections it cites.
