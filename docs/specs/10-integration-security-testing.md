# Spec 10 · Integration, Security, Testing, and Deployment

| | |
|---|---|
| **Priority** | P0 release slice; P1 release slice |
| **Build order** | 8 (P0, after 01–07 P0 work and S1) and 11 (P1) |
| **Requirement area** | OPS |
| **Status** | Ready for approval. Vercel, Vitest, Playwright, axe approved (I-11, I-12). |

## 1. Purpose and scope

Prove the MVP works end to end, securely, accessibly, and responsively, then deploy it. Covers integration of flows F1–F4 and F8, the full security test suite, accessibility and responsive verification, performance checks, environments, deployment, and release checklists. Detail lives in `docs/testing/TEST-PLAN.md` and `docs/security/SECURITY.md`.

## 2. Requirements

| ID | Requirement | Source |
|---|---|---|
| REQ-OPS-01 | Core workflows operate without critical errors | NFR-009 |
| REQ-OPS-02 | Users cannot access or modify data outside their permissions | NFR-007 |
| REQ-OPS-03 | Private information protected per visibility rules | NFR-008 |
| REQ-OPS-04 | Primary pages without noticeable delay; target LCP ≤ 2.5 s | NFR-005, PRD targets |
| REQ-OPS-05 | Current desktop and mobile browsers | NFR-011 |
| REQ-OPS-06 | Accessibility and responsive requirements met | NFR-001–004, NFR-002 |
| REQ-OPS-07 | All security tests pass in CI before merge; Security Advisor clean before release | SDD §6.5, §8.1 |
| REQ-OPS-08 | MVP definition of done | PRD §12, SDD §7.3 |

## 3. Flows covered

P0 release: F1, F2, F3, F4, F8 walked with personas Jordan, Alex, Taylor (UX §12). P1 release: F5, F6, F7, F9, F10, F11.

## 4. Rules

- Environments: local (Supabase CLI), Vercel preview (per pull request, pointing at a non-production Supabase project), Vercel production.
- Migrations applied to remote projects only via `supabase db push` from CI or the documented command; never by dashboard edits.
- Production secrets in the host's environment settings; no service-role key in P0 production unless the catalog module or deletion (I-7) is approved and built.
- Fixture seed never runs against production. The starter catalog import runs only after D10 and T30.
- Free tier: keep the project active during evaluation (SDD §8.1).

## 5–7. Data, functions, and security

All 16 tables, 12 SQL functions, 8 trigger functions (7 migrated; D19 pending). Security suite T1–T30, plus T32 (username availability, M-1) and T33 (username not updatable, M-2); T31 for D16 when deletion ships. See SECURITY.md for the threat list and checks.

## 8. States

Global error boundary and not-found pages; network failure banners; no stack traces shown to users.

## 9. Accessibility and responsive

Automated axe on every P0 screen; manual keyboard and screen-reader passes; checks at 320, 768, 1024, 1440 px and 200 % zoom (breakpoints final after UX #2).

## 10. Dependencies

All P0 specs complete; M-1 and M-2 applied in every environment; production content requires D10 → T30 → starter import, otherwise the P0 release is a fixture-backed demo, which must be stated in the release notes.

## 11. Acceptance criteria

- **Given** CI on main, **then** type check, lint, unit, pgTAP (T1–T30), Playwright P0 flows, and axe checks all pass.
- **Given** the production deployment, **then** a guest cannot read any table through the Data API with the anon key, and the only function a guest can execute is `is_username_available`, which returns a boolean.
- **Given** each P0 flow, **when** walked by the team on mobile, tablet, and desktop, **then** it completes with no critical errors.
- **Given** H1, D1, D2 on a mid-range mobile profile, **then** LCP ≤ 2.5 s with fixture data.
- **Given** the Supabase Security Advisor, **when** run before release, **then** it reports no new findings.
- **Given** the release, **then** the RTM shows every P0 requirement linked to a passing test.

## 12. Tests

See TEST-PLAN.md: functional, integration, security, accessibility, responsive, performance, and persona walkthroughs.

## 13. Exclusions

Load testing beyond MVP usage, penetration testing by third parties, monitoring and alerting beyond host defaults, multi-region, backups beyond Supabase defaults.
