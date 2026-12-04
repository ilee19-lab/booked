# Spec-Driven Development Workflow

Seven steps for every task in `specs/00-implementation-sequence.md`. One task per branch and pull request.

| Step | What happens | Inputs | Output | Done when |
|---|---|---|---|---|
| **1. Specify** | Confirm the task's spec section, acceptance criteria, and blocking decisions. If anything is unclear or needs a rule change, stop and log an issue. | Spec, UX spec, SDD, OPEN-DECISIONS | Task card with AC IDs | No open blocker for this task |
| **2. Plan** | Write a short plan: files to touch, queries and RPCs used, zod schemas, states, tests. Check it against the spec's exclusions. | Step 1 | Plan in the PR description (and the AI log if AI-assisted) | Reviewer agrees the plan adds nothing beyond the spec |
| **3. Implement** | Write tests first where practical (pgTAP/unit), then code. Follow CLAUDE.md rules. | Plan | Code + tests | Builds; lint and types clean |
| **4. Test** | Run unit, pgTAP, Playwright, axe for the task; manual keyboard and viewport check. | Step 3 | Test results | All listed tests pass |
| **5. Evaluate** | Review against acceptance criteria, privacy rules, accessibility, and the exclusions list. Compare with UX states. | Spec, results | Review notes | Every AC demonstrably met; no scope creep |
| **6. Refine** | Fix findings; re-run tests. If a finding implies a rule change, raise it as a decision instead of changing behavior. | Review notes | Updated PR | Reviewer approves |
| **7. Document** | Update RTM status, AI log entry, any spec clarifications (marked as such), and changelog. | Merged PR | Updated docs | RTM row and log updated |

## Branch and commit conventions

- Branch: `<task-id>-short-name` (e.g. `disc-3-book-detail`).
- Commit messages reference the task and AC IDs.
- PR template: task ID, spec link, AC checklist, tests run, screenshots at three widths, decisions touched.

## Stop rules

Stop and ask the owner when: a task needs a schema, RLS, or migration change; a requirement conflicts with another; a design item marked Open would have to be finalized to proceed; or the only way forward would add functionality.
