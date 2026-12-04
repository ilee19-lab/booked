# Spec 08 · Reader Matching and Follow Relationships

| | |
|---|---|
| **Priority** | P1 |
| **Build order** | 9 (after the P0 release slice) |
| **Requirement area** | SOC |
| **Status** | Specified for planning. **Blocked by approval of the D19 follow-up migration** (`accept_pending_on_public`) for follow requests on profiles that later turn public. |

## 1. Purpose and scope

Follow readers (with requests for private profiles), manage requests (P5), view follower and following lists (P4), and see suggested readers with shared interests (M1). Adds the Matching navigation item.

## 2. Requirements and user stories

| ID | Requirement | Source |
|---|---|---|
| REQ-SOC-01 | Follow other readers | FR-032 |
| REQ-SOC-02 | Following a private profile sends a request; owner accepts or declines; turning public accepts pending requests | FR-040, D1, D19 |
| REQ-SOC-03 | Identify readers with similar preferences by shared genres and interests; show shared interests | FR-034–036 |
| REQ-SOC-04 | Private and blocked users never suggested | D6, D12 |
| REQ-SOC-05 | Lists: private entries hidden but counted; private profiles' lists restricted | R2b |
| REQ-SOC-06 | No follows across a block | D12 |

User stories: **US-010**, **US-011**, **US-015**.

## 3. Screens and flows

UX §10 P4, P5, M1; P3 Requested variant; flows F5, F7.

## 4. Functional rules

- Follow = insert `follows(followee_id)`; `set_follow_status` sets `accepted` for public, `pending` for private.
- Unfollow / cancel request / decline = delete the row (either party). Accept = followee updates `pending → accepted`.
- **[Approved, needs migration]** Changing a profile to public accepts its pending requests (D19). Until the migration is approved and applied, do not ship follow requests.
- Lists via `get_follow_list(username, kind, cursor)`; suggested readers via `suggest_readers(limit)`.
- P3 shows Follow / Requested / Following states; Request button on Locked.
- **[I-9]** Enabling follow requests also enables the S1 dialog sentence about pending requests being accepted automatically (spec 09). Both ship only with the D19 migration.

## 5. Interactions and validation

Buttons show state in text, not color only; actions disable while pending; errors keep state unchanged.

## 6. Tables and approved functions

`follows`, `profiles`, `user_preferences`, `tags`; `get_follow_list`, `suggest_readers`, `get_profile_card`; triggers `set_follow_status`, `remove_follows_on_block`, D19 (pending migration).

## 7. Auth, authorization, RLS

Follows readable by either party only; third-party lists only through `get_follow_list`. Insert as follower with no block. Update only by followee, only pending → accepted.

## 8. States

Loading lists; empty "No followers yet" / "No requests"; list-restricted copy for private profiles; matching empty state.

## 9. Accessibility and responsive

Matching cards list shared tags in text. Request list actions have explicit names ("Accept @name").

## 10. Dependencies

P0 release; D19 migration approval; spec 09 (blocking) for D12 interplay.

## 11. Acceptance criteria

- **Given** A follows public B, **then** the follow is accepted immediately and B's counts update.
- **Given** A follows private B, **then** the follow is pending, A sees "Requested", and B sees A in P5.
- **Given** B accepts, **then** A sees B's full profile.
- **Given** B has pending requests and switches to public, **then** all pending requests become accepted (after D19 migration).
- **Given** M1, **then** no private user and no user with a block in either direction appears, and each card shows the shared tags.
- **Given** a private user's follower list viewed by a non-follower, **then** it is not viewable.

## 12. Tests

pgTAP T-tests for follows, blocks, and `get_follow_list` (SDD §12.8), plus a new test for D19 once migrated; Playwright F5, F7; axe on P4, P5, M1.

## 13. Exclusions

Messaging (P2), follow notifications, recommending readers by anything other than shared tags, mutual-follow features.
