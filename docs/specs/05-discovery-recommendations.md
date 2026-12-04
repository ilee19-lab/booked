# Spec 05 · Book Discovery and Recommendations

| | |
|---|---|
| **Priority** | P0 (search D3: P1, FR-019) |
| **Build order** | 5 (after 04) |
| **Requirement area** | DISC |
| **Status** | Ready for approval. I-2 and I-14 decided 3 Dec 2026. Production content needs D10 → T30 → starter import. |

## 1. Purpose and scope

Discover (D1): 10 explained recommendations plus catalog browsing. Book detail (D2): book information, rating summary, reviews, and actions (Save to Want to Read, Write review, Post update). Completes the first vertical slice (sign-up → profile → quiz → recommendations).

## 2. Requirements and user stories

| ID | Requirement | Source |
|---|---|---|
| REQ-DISC-01 | Browse available books | FR-014 |
| REQ-DISC-02 | Show title, author, description, cover (placeholder until D10) | FR-015, D10 |
| REQ-DISC-03 | Personalized recommendations from saved preferences | FR-016 |
| REQ-DISC-04 | Compare preferences with book tags; each result shares ≥ 1 tag | FR-017 |
| REQ-DISC-05 | Book details reachable from every result | FR-018 |
| REQ-DISC-06 | Up to 10 recommendations per user; fewer when fewer match; never padded | D9, I-14 |
| REQ-DISC-07 | Each recommendation shows "Because you like …" | FR-045, ruling B |
| REQ-DISC-08 | No diversity mixing or explore section | Ruling E |
| REQ-DISC-09 | Rating average and count only at ≥ 3 ratings | FR-025, D4a |
| REQ-DISC-10 | Private reviewers' text hidden from non-followers, without indication | FR-025, D4 |
| REQ-DISC-11 | Save a book to Want to Read, with read-back on P1; never overwrite an existing status | FR-020a, D18, I-2 |
| REQ-DISC-12 | (P1) Search by title or author; external results labeled | FR-019 |

User stories: **US-004**, **US-005**, **US-008a**.

## 3. Screens and flows

UX D1, D2, §4.1–4.3; flows F1 (end) and F2. P1: D3.

## 4. Functional rules

- **Recommendations:** read `recommendations` (owner only) ordered by `score` desc, then `book_id`; resolve `matched_tag_ids` to tag names. Refresh calls `refresh_recommendations()` then re-reads.
- **[Approved, I-14]** Show up to 10 valid recommendations: whatever the function returns. 1–9 render normally; 0 shows the empty state. Never pad with unmatched books (FR-017, ruling E). No layout may assume exactly 10.
- Recommendations exclude books on the user's shelf or already reviewed; this is the approved function behavior.
- **Catalog browse:** `books` with keyset pagination. **[I-3]** Order default title A–Z.
- **Rating summary:** `book_rating_stats(book_ids[])` returns null count and average below 3 ratings; render "Fewer than 3 ratings". Batch ≤ 100 ids per call.
- **Reviews on D2:** `posts` where `book_id` and `post_type = 'review'`, newest first, joined to author profile under RLS. Private authors' rows simply do not return; no "hidden" count. **[Pending visual review #8]** whether rating-only reviews are listed or only counted.
- **Cover:** always the placeholder until the D10 follow-up migration adds cover fields. **[Wireframing #5]** placeholder style.
- **[Approved, I-2] Save to Want to Read never overwrites.** D2 reads the user's shelf row for the book:
  - none → "Save to Want to Read" (insert only; no upsert). Success toast; P1 shows it.
  - `want_to_read` → saved state.
  - `currently_reading` / `read` → no Save action; show the status (e.g. "You're currently reading this", "You've read this"; **[Wireframing]** wording).
  - A unique conflict on insert (e.g. another tab) → re-read the row and show its status; nothing is overwritten.
- **Write review / Post update** buttons open H2 / H3 (spec 06) with the book preselected.
- No page count is shown (D10 field).

## 5. Interactions and validation

Whole book card is one link. Back from D2 restores D1 scroll and grid position. Refresh disables while running. Save disables while saving and becomes "Saved" afterward.

## 6. Tables and approved functions

`books`, `tags`, `book_tags`, `recommendations`, `posts`, `profiles`, `shelf_entries`. Functions: `refresh_recommendations`, `book_rating_stats`.

## 7. Auth, authorization, RLS

Catalog read for authenticated users; writes service role only (no client writes). Recommendations owner only. Review visibility via `can_view_profile(author_id)`. Shelf insert/update owner only (`book_id`, `status` grants).

## 8. States

UX §7 rows D1 and D2: skeleton grid; refreshing; no-matches empty state (**[Wireframing #10]** P0 copy); "No books yet"; not found; "No reviews yet"; "Saved to Want to Read".

## 9. Accessibility and responsive

Explanation is text, not only chips; rating summary has a text equivalent; grid reflows (**[Wireframing]** columns); covers reserve 2:3 space to avoid layout shift (LCP target ≤ 2.5 s).

## 10. Dependencies

Specs 01–04. Fixture books tagged with draft tags. D10 follow-up migration for real covers (later).

## 11. Acceptance criteria

- **Given** a user whose preferences match only 4 fixture books, **when** D1 loads, **then** exactly 4 recommendation cards appear and no unmatched book is shown.
- **Given** a user who completed the quiz with matching fixture books, **when** D1 loads, **then** up to 10 recommendation cards appear, each showing "Because you like" with at least one tag name.
- **Given** a recommendation card, **when** inspected, **then** every listed tag is one the user prefers and the book carries.
- **Given** a book with 2 ratings, **when** D1 or D2 shows it, **then** "Fewer than 3 ratings" appears with no average and no count.
- **Given** a book with 3 ratings of 4, 4, 5, **when** D2 loads, **then** "4.33 · 3 ratings" (formatted per design) appears.
- **Given** a private reviewer the viewer does not follow, **when** D2 loads, **then** their review is absent, nothing indicates it exists, and their rating still counts in the summary.
- **Given** D2, **when** the user saves to Want to Read, **then** a confirmation appears and the book is listed on P1.
- **Given** a book the user is Currently Reading or has Read, **when** D2 loads, **then** no Save action is offered, the current status is shown, and the shelf status is unchanged.
- **Given** a Save attempt that hits an existing row, **when** it completes, **then** the stored status is unchanged and D2 shows it.
- **Given** any book, **when** displayed, **then** the placeholder cover is used and no page count appears.
- **Given** D1, **when** the user opens a book and returns, **then** the scroll and grid position are restored.
- **Given** a user with no matching books, **when** D1 loads, **then** the recommendations empty state shows and no unmatched books are inserted.

## 12. Tests

- **Automated:** pgTAP for rating threshold (D4a) and private-review exclusion (SDD §5.5 T17–T24 as applicable); unit tests for the explanation formatter; Playwright F2 (discover → detail → save → P1 read-back); axe on D1, D2.
- **Manual:** screen reader on cards and summary; zoom 200 %; mobile grid.

## 13. Exclusions

Search (P1), Open Library calls, real covers, page counts, starter catalog import, external results, recommendations from other users, diversity/explore sections, book editing UI.
