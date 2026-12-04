# Spec 07 · Social Feed and Interactions

| | |
|---|---|
| **Priority** | P0 feed (H1); P1 likes and comments (H4) |
| **Build order** | 7 (after 06); P1 part after the P0 release slice |
| **Requirement area** | FEED |
| **Status** | P0 ready for approval. P1 depends on I-4 (rate limits). |

## 1. Purpose and scope

H1 Home: the authenticated community feed of reviews (with text) and reading updates, newest first, 20 per page. P1: like and comment (H4 post and comments).

## 2. Requirements and user stories

| ID | Requirement | Source |
|---|---|---|
| REQ-FEED-01 | Authenticated community feed as the primary social experience | FR-027 |
| REQ-FEED-02 | Feed shows reviews and reading updates only | FR-028, ruling D |
| REQ-FEED-03 | Identify each post's author | FR-029 |
| REQ-FEED-04 | Every visible post, newest first; no following filter | FR-033, D7 |
| REQ-FEED-05 | Rating-only reviews never appear | D2 |
| REQ-FEED-06 | 20 per page, keyset pagination, "Load more" | SDD, UX §4.8 |
| REQ-FEED-07 | (P1) Like: count and "liked by you"; no liker list | FR-030, D5, D12c |
| REQ-FEED-08 | (P1) Flat comments visible to anyone who can see the post; private users told on first comment | FR-031, D5, D14 |
| REQ-FEED-09 | (P1) Comment delete by its author or the post's author | SDD §6.3 |

User stories: **US-007** (P0), **US-009** (P1).

## 3. Screens and flows

UX H1, §4.4 review card, §4.5 reading-update card; P1: H4, F6.

## 4. Functional rules

- **[Approved]** One `get_feed(p_before_created_at, p_before_id, p_limit=20)` call per page. It applies visibility (INVOKER, so RLS) and excludes rating-only reviews; the UI does not filter further.
- Cursor = last item's `created_at` and `post_id`.
- **[Approved]** New readers still see public posts; a truly empty feed shows the empty state pointing to Discover.
- Book reference in a card opens D2; author opens P3 (P1 for own posts).
- **[Wireframing #7]** truncation default 6 lines + in-place "Read more".
- No cover in feed cards until the D10 follow-up migration adds it to `get_feed`.
- **P1 likes:** insert/delete own `post_likes` row; display `like_count` and own-row presence. Never query or show who liked.
- **P1 comments:** `get_comments(post_id, cursor)` for reading; insert into `comments` (1–1000 chars); first comment by a private user shows the notice "Your comment is visible to everyone who can see this post"; delete allowed for comment author or post author. Rate limits per ruling F once I-4 is decided; message "Please slow down", no invented thresholds.

## 5. Interactions and validation

"Load more" is a button; newly loaded items are announced; focus stays logical. P1: like toggles optimistically and rolls back on error; comment body counter 1000.

## 6. Tables and approved functions

P0: `get_feed`. P1: `post_likes`, `comments`, `get_comments`; trigger `bump_post_counters`.

## 7. Auth, authorization, RLS

Feed requires a session (middleware + function). P1: like only visible posts; comment only on visible posts with no block between users; `post_likes` select returns own rows only.

## 8. States

UX §7 H1: skeleton cards; loading more; empty (point to Discover); retry banner. P1 H4: comment loading, empty "No comments yet", post failure keeps text.

## 9. Accessibility and responsive

Single column at every width with readable line length; cards are articles with headings; timestamps have machine-readable `datetime`; like button has `aria-pressed` and the count in text.

## 10. Dependencies

Specs 01–06. P1: I-4, spec 08 for follows (not needed for feed visibility of public posts).

## 11. Acceptance criteria

- **Given** a signed-in user, **when** H1 loads, **then** up to 20 posts appear newest first, each with the author's avatar, display name, and @username.
- **Given** a rating-only review exists, **when** any user loads H1, **then** it is not shown.
- **Given** a private author the viewer does not follow, **when** H1 loads, **then** none of that author's posts appear.
- **Given** more than 20 visible posts, **when** the user selects Load more, **then** the next 20 load with no duplicates or gaps.
- **Given** a new user with no follows and some public posts, **when** H1 loads, **then** public posts appear.
- **Given** no visible posts, **when** H1 loads, **then** the empty state with a Discover link appears.
- **(P1) Given** a post with likes, **when** viewed, **then** only the count and "liked by you" appear, and no API call can list likers.
- **(P1) Given** a private user commenting for the first time, **when** they open the comment box, **then** the visibility notice appears.

## 12. Tests

- **Automated:** pgTAP for `get_feed` visibility and rating-only exclusion, T-tests for likes (D12c) and comments (D12); Playwright H1 pagination; axe on H1 (and H4 in P1).
- **Manual:** screen reader with Load more; long-text truncation; mobile.

## 13. Exclusions

Following-only filter, algorithmic ranking, resharing, free-form posts, notifications, real-time updates, threaded replies, liker lists, likes and comments in P0.
