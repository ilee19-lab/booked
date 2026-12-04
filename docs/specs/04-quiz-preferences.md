# Spec 04 · Reading Preferences and Quiz

| | |
|---|---|
| **Priority** | P0 (updating preferences and retaking the quiz: P1, FR-013) |
| **Build order** | 4 (after 02; parallel with 03 allowed) |
| **Requirement area** | QUIZ |
| **Status** | Ready for approval. Final question and tag content is an **external dependency**; build with draft fixtures. |

## 1. Purpose and scope

Onboarding step 3 (O3): present the quiz, validate answers, submit them in one call, and hand the user to Discover with recommendations already built. P1 adds retaking the quiz and editing interests (F11), which preserve hand-added interests.

## 2. Requirements and user stories

| ID | Requirement | Source |
|---|---|---|
| REQ-QUIZ-01 | Provide a quiz that collects reading preferences | FR-009 |
| REQ-QUIZ-02 | Collect genres, themes, reading interests | FR-010 |
| REQ-QUIZ-03 | Validate responses before submission | FR-011, §9.3 |
| REQ-QUIZ-04 | Save responses to the account | FR-012 |
| REQ-QUIZ-05 | About 10 questions in 3 groups (6 direct, 4 fun); genre question required; others skippable | D8 |
| REQ-QUIZ-06 | Single choice = exactly 1 if answered; multiple choice ≤ the question's maximum | §9.3 |
| REQ-QUIZ-07 | (P1) Update preferences; retake keeps hand-added interests | FR-013, D8, §9.2 |

User stories: **US-003** (P0).

## 3. Screens and flows

UX O3; F1 continues O2 → O3 → D1. P1: F11 from P2 (Retake quiz, interests editor).

## 4. Functional rules

- **[Approved]** Questions and options load from `quiz_questions` and `quiz_options` (active only), ordered by `group_no`, `position`.
- **[Approved]** Required means `min_selections ≥ 1`. Single choice is radio; multiple choice is checkboxes disabled at `max_selections` with an announced message.
- **[Approved]** One submission: `submit_quiz(option_ids[])`. It validates everything, replaces answers, rebuilds quiz preferences without touching manual ones, rebuilds recommendations, and sets `onboarding_completed_at` the first time. The client never writes `quiz_answers` or `quiz_weight`.
- Answers are held in client state across groups until Submit. Back keeps answers. Leaving the page loses unsaved answers (no draft storage: not in requirements).
- **[Pending visual review #6]** One group per view vs. one question per view; the state model must support both.
- **[External dependency]** Question copy and tag mapping. Development uses a draft fixture set that respects the D8 structure.
- **P1 (F11), confirmed by I-8:** Retake reuses O3 from P2 and returns to P2. Manual interest editing writes `user_preferences` (`tag_id`, `is_manual`) only, then calls `refresh_recommendations()`. Neither ships in P0.

## 5. Interactions and validation

| Rule | Client | Server | Message |
|---|---|---|---|
| Genre answered | Block Continue on its group | `submit_quiz` step 4 | "Choose at least one genre" |
| Max selections | Disable extra checkboxes | step 4 | "Choose up to N" |
| Valid option ids | Built from loaded data | step 3 | "Something changed in the quiz. Reload and try again." |
| Duplicates | Set semantics | step 2 | (should not occur) |

`22023` errors name the failing question id; map it to that question's inline error and jump to its group. Submit failure keeps all answers.

## 6. Tables and approved functions

`quiz_questions`, `quiz_options`, `quiz_option_tags`, `quiz_answers`, `user_preferences`, `tags`, `recommendations`, `profiles.onboarding_completed_at`. Functions: `submit_quiz`, `refresh_recommendations` (P1 editing), internal `rebuild_recommendations`.

## 7. Auth, authorization, RLS

Quiz content readable by authenticated users. `quiz_answers` and `recommendations`: owner read, no client writes. `user_preferences`: readable per `can_view_profile`; client may write only `tag_id`, `is_manual`. Tests T7–T12 and the retake transaction tests in SDD §9.4 cover this.

## 8. States

Loading questions (skeleton); submitting ("Preparing your recommendations"); errors per §5; submit failure banner with Retry. Success navigates to D1.

## 9. Accessibility and responsive

Each question is a `fieldset` with `legend`; requirement shown in text ("Required" / "Optional"); "Choose up to N" announced; group progress announced ("Group 1 of 3"). Mobile layout per #6 default.

## 10. Dependencies

Specs 01, 02. Draft quiz fixture. Fixture books tagged with the draft tags (for meaningful recommendations in spec 05).

## 11. Acceptance criteria

- **Given** O3, **when** it loads, **then** active questions appear in group and position order with the correct control type.
- **Given** no genre selected, **when** the user tries to continue past the genre question's group, **then** the inline error appears and they stay.
- **Given** a multi-choice question with max 3, **when** 3 are checked, **then** the remaining options are disabled and the limit is announced.
- **Given** valid answers, **when** the user submits, **then** one `submit_quiz` call is made, `onboarding_completed_at` is set, recommendations exist, and the user lands on D1.
- **Given** a request crafted to skip the genre question or exceed a maximum, **when** it reaches `submit_quiz`, **then** it is rejected and nothing is written.
- **Given** a submit failure, **when** the error shows, **then** every answer is still selected.
- **(P1) Given** a user with a hand-added interest, **when** they retake the quiz, **then** the manual interest remains.

## 12. Tests

- **Automated:** pgTAP for `submit_quiz` validation and the retake transaction (SDD §9.3–9.4); unit tests for client limits and error mapping; Playwright O3 happy path and genre-missing path; axe on O3.
- **Manual:** keyboard and screen reader through all groups; mobile one-question view.

## 13. Exclusions

Personality-style results pages, quiz drafts saved mid-way, admin quiz editing UI, final content authoring (external), retake and interests editing in P0 (I-8).
