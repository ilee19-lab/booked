# Spec 09 · Settings, Account Management, and Remaining P1

| | |
|---|---|
| **Priority** | P0: S1 privacy setting and log out. P1: blocked list (S2), blocking, account deletion (S3), shelf organization, review editing, interest editing and quiz retake, search, rate limits. |
| **Build order** | S1 with the P0 work (after 03); P1 items at order 10 |
| **Requirement area** | SET |
| **Status** | S1 ready for approval (I-9 decided). P1 still needs I-4, I-5, I-7. |

## 1. Purpose and scope

S1 Settings (privacy and log out) for P0. P1: block and unblock (F9), blocked list (S2), account deletion (F10, S3), shelf organization (Currently Reading and Read views), and a collection point for P1 items specified elsewhere (review editing in 06, likes/comments in 07, interest editing and retake in 04, search in 05).

## 2. Requirements and user stories

| ID | Requirement | Source | Priority |
|---|---|---|---|
| REQ-SET-01 | Change public/private with a consequence dialog | FR-039, D1, D19 | P0 |
| REQ-SET-02 | Log out | FR-002 | P0 |
| REQ-SET-03 | Block another user; hidden both ways; no follows or comments between them; unblocking restores visibility, not follows | FR-043, D12 | P1 |
| REQ-SET-04 | Blocked list: username, display name, avatar, date; Unblock only | D12b | P1 |
| REQ-SET-05 | Delete account permanently after re-authentication; no grace period | FR-044, D16, ruling G | P1 |
| REQ-SET-06 | Organize books into Want to Read, Currently Reading, Read | FR-020–022 | P1 |
| REQ-SET-07 | App-level rate limits on social writes; known bypass via direct Data API accepted | Ruling F | P1 |

User stories: **US-014** (P0), **US-008b**, **US-016**, **US-017** (P1).

## 3. Screens and flows

UX S1 (P0), §10 S2, S3; flows F8 (P0), F9, F10 (P1).

## 4. Functional rules

- **S1:** update `profiles.visibility`. The dialog always shows consequences. **To private:** current followers stay; everyone else sees only the card. **To public:** **[Approved, I-9]** the sentence about pending follow requests being accepted automatically is **hidden** in P0; it appears only once follow requests ship (spec 08, with the D19 migration).
- S1 updates `visibility` through the same allowlisted profile-update action as spec 03 (I-6).
- **Log out:** Supabase sign-out; redirect to G1.
- **Block (P1):** insert `blocks(blocked_id)`; `remove_follows_on_block` removes follows both ways. Entry from P3 (with confirmation). Unblock deletes the row.
- **Delete account (P1):** re-authenticate (**I-5**), type username, then a server-only action deletes the auth user (**I-7**); cascades remove profile data; storage objects removed; sign out to G1.
- **Shelves (P1):** owner `shelf_entries` status updates and views per status on P1.
- **Rate limits (P1):** per ruling F, in Next.js server actions; counter store per **I-4**; thresholds to be set by the owner (none in sources).

## 5. Interactions and validation

Confirmation dialogs trap focus and return it. Deletion requires exact username match; destructive button styling. Errors keep state.

## 6. Tables and approved functions

`profiles`, `blocks`, `follows`, `shelf_entries`; `get_blocked_users`; triggers `remove_follows_on_block`, D19 (pending).

## 7. Auth, authorization, RLS

Visibility updates by owner only (column grant). Blocks readable and writable by the blocker only. Deletion uses the service role only inside the approved module (I-7).

## 8. States

S1: saving; "Privacy updated"; failure. S2: empty "You haven't blocked anyone". S3: re-auth failure; deletion failure (account intact).

## 9. Accessibility and responsive

Dialog semantics; radio group for visibility; destructive actions labeled with consequence text.

## 10. Dependencies

S1: specs 01–03. P1: spec 08 for follows; I-4, I-5, I-7.

## 11. Acceptance criteria

- **Given** a public user on S1, **when** they choose Private and confirm, **then** visibility is private and another user now sees the Locked variant on P3.
- **Given** the change dialog, **when** opened, **then** the consequence copy is shown and Cancel leaves the setting unchanged.
- **Given** a P0 build, **when** a private user opens the change-to-public dialog, **then** no sentence about follow requests appears.
- **Given** a signed-in user, **when** they log out, **then** they reach G1 and app routes redirect to G3.
- **(P1) Given** A blocks B, **then** each sees the other's profile as Not found, follows between them are gone, and B cannot comment on A's posts.
- **(P1) Given** A unblocks B, **then** profiles become visible per normal rules and no follow is restored.
- **(P1) Given** S3 after re-authentication and typed username, **when** confirmed, **then** the account and content are removed immediately and the user is at G1.

## 12. Tests

pgTAP for visibility transitions and block effects (SDD §9.4, §12.8); Playwright F8 (P0), F9, F10 (P1); axe on S1–S3.

## 13. Exclusions

Email or password change screens, notification settings, data export, grace period, reporting and admin tools, username change, messaging settings.
