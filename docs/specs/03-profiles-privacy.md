# Spec 03 · Profiles and Privacy

| | |
|---|---|
| **Priority** | P0 (follow, request, block actions are P1: specs 08 and 09) |
| **Build order** | 3 (after 02) |
| **Requirement area** | PROF |
| **Status** | Ready for approval. I-8 decided: interests editing is P1. I-6 decided: allowlisted update path; **PROF-3 needs migration M-2** (database enforcement). |

## 1. Purpose and scope

Show the reader's own profile (P1), let them edit it (P2), and show other readers' profiles (P3) in exactly the variants the privacy rules allow. Privacy enforcement is in the database; this spec renders the result faithfully.

**Screens:** P1 My profile, P2 Edit profile, P3 Other user's profile. Privacy setting change is S1 (spec 09).

## 2. Requirements and user stories

| ID | Requirement | Source |
|---|---|---|
| REQ-PROF-01 | Edit display name, bio, avatar | FR-006, D11 |
| REQ-PROF-02 | Show reading interests and reading activity on the profile | FR-007 |
| REQ-PROF-03 | View other users' accessible profiles | FR-008, D1 |
| REQ-PROF-04 | Private profile: non-followers see the card only | FR-039, D1 |
| REQ-PROF-05 | A block makes the profile indistinguishable from a missing account | D12 (blocks are created in P1; the rule holds from P0) |
| REQ-PROF-06 | Want to Read shown on the profile | FR-020a, D18 |
| REQ-PROF-07 | Username not editable in P0 | Decision #11 |
| REQ-PROF-08 | Reading history = reading-update posts, all kept on re-read | Ruling C |
| REQ-PROF-09 | Edit reading interests: **P1** (with FR-013) | FR-006 interests part, FR-013; I-8 |
| REQ-PROF-10 | Profile updates only through an allowlist that excludes `username`; enforced in the database | Decision #11, I-6 |

User stories: **US-002**, **US-008a** (read-back), **US-014** (display side).

## 3. Screens and flows

UX §5 P1, P2, P3 and §4.6 profile header variants. P3 variants: Public, Locked, Requested (P1 only), Not found.

## 4. Functional rules

- **Resolving P3 (no new functions):**
  1. Call `get_profile_card(username)`. No row → **Not found** ("This account isn't available"). This covers missing accounts and blocks in either direction.
  2. Select the `profiles` row by id under RLS. A row → **Public** variant (public profile, owner, or accepted follower). No row but a card → **Locked**.
  3. In Public, load interests (`user_preferences` joined to `tags`), Want to Read (`shelf_entries` status `want_to_read` with `books`), reviews and reading updates (`posts` by `author_id`). RLS filters them.
- **[Approved]** Locked shows only card fields plus the "Private" label and explanatory copy. Nothing else is requested.
- **[Approved]** Avatars are public; show them in every variant that shows a card.
- **[Approved]** P1 shows Want to Read, Reviews, Reading updates. Currently Reading and Read views are P1 (FR-020–022). **[Wireframing]** whether P0 shows a derived shelf status; default no.
- **[Approved]** Owner review cards have no actions in P0 (editing is FR-026, P1).
- **[Approved]** Follower and following counts are displayed; lists open only in P1 (`get_follow_list`).
- **[Approved]** P2 edits display name, bio, avatar. **[Pending visual review #11a]** read-only username on P2 (default shown).
- **[Approved, I-8]** No interests editor on P2 in P0. Interests shown in P0 are those produced by the quiz, read-only. Editing and retakes arrive in P1 (spec 04, QUIZ-2).
- **[Approved, I-6] Allowlisted update path.** All profile updates go through one Server Action (`updateProfile`) whose zod schema is strict (unknown keys rejected) and allows only `display_name`, `bio`, `avatar_path`, and `visibility` (the last only from O2 and S1). No other code path writes `profiles`. Database enforcement: M-2 revokes the `username` column privilege, so a direct Data API update of `username` fails.

## 5. Interactions and validation

Same field rules as spec 02 (display name 1–50, bio ≤ 300, avatar type and size). Save → "Profile updated" → P1. Cancel discards. Avatar remove sets `avatar_path` null and deletes the stored object.

## 6. Tables and approved functions

`profiles`, `user_preferences`, `tags`, `shelf_entries`, `books`, `posts`; Storage `avatars`. Functions: `get_profile_card`, `book_rating_stats` (where book cards show ratings). Helper `can_view_profile` and `has_block_with` act inside RLS.

## 7. Auth, authorization, RLS

- Every read is a normal RLS-filtered query with the user's session. Never fall back to the service role to "fill in" a missing profile.
- Profile update uses the owner column grant, narrowed by M-2 to `display_name`, `bio`, `avatar_path`, `visibility`. P2 never sends `visibility` (that is S1).
- Security tests T1–T16 (SDD §9.4) cover the visibility matrix; spec adds UI-level checks below.

## 8. States

Per UX §7 rows P1, P2, P3: skeleton header and sections; per-section empty states with a next step; save errors keep input; the four P3 variants.

## 9. Accessibility and responsive

Profile header stacks on mobile. Tabs or sections are keyboard reachable; the "Private" label is text, not an icon only. Not found page has a heading and a route back to Home.

## 10. Dependencies

Specs 01, 02. Want to Read data comes from spec 05; reviews and updates from spec 06 (sections show empty states until then). **M-2 applied before PROF-3 ships.**

## 11. Acceptance criteria

- **Given** a public user B, **when** user A opens B's profile, **then** the full Public variant shows interests, Want to Read, reviews, and updates.
- **Given** a private user B that A does not follow, **when** A opens B's profile, **then** only avatar, display name, @username, "Private", counts, and explanatory copy appear, and the network responses contain no bio, interests, shelves, or posts.
- **Given** A and B with a block in either direction (seeded), **when** A opens B's profile URL, **then** the page is identical to that of a non-existent username.
- **Given** a review B wrote with no text, **when** A views B's profile, **then** it appears as a rating-only review in the profile's review list (it is never in the feed).
- **Given** P2, **when** the user changes display name and bio and saves, **then** P1 shows the new values and "Profile updated" is announced.
- **Given** P2, **when** inspected, **then** there is no editable username control and no interests editor.
- **Given** a signed-in user, **when** they send a direct Data API update of their own `username`, **then** it is rejected with a permission error and the username is unchanged (T33).
- **Given** the profile-update action, **when** it receives a `username` key or any unknown key, **then** it rejects the request without writing.
- **Given** a user who re-read a book, **when** their profile is viewed, **then** all earlier Started, Progress, and Finished updates remain listed.

## 12. Tests

- **Automated:** pgTAP T1–T16 (visibility, blocks, card function) and **T33**; unit test for the strict update schema; Playwright with seed users A–E for the four P3 variants; a network assertion that the Locked variant returns no private fields; axe on P1, P2, P3.
- **Manual:** screen reader on Locked and Not found; check that no "hidden content" counts or teasers appear anywhere.

## 13. Exclusions

Follow, Request, Block buttons (P1); follower lists (P1); shelf organization (P1); username changes; interests editing (P1, I-8); quiz retake (P1, I-8).
