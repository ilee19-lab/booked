# Spec 06 · Reviews and Reading Updates

| | |
|---|---|
| **Priority** | P0 (edit and delete own reviews: P1, FR-026) |
| **Build order** | 6 (after 05) |
| **Requirement area** | POST |
| **Status** | Ready for approval. I-15 decided (picker = shelf books + P0 catalog browse). Existing-review presentation is UX #9 (visual review). |

## 1. Purpose and scope

The **Post** action and its two options; H2 Write review; H3 Post reading update, including re-reads and the shelf effects. P1 adds editing and deleting own reviews.

## 2. Requirements and user stories

| ID | Requirement | Source |
|---|---|---|
| REQ-POST-01 | Submit a 1–5 rating (required) | FR-023, D2 |
| REQ-POST-02 | Write and publish a review; text optional ≤ 5,000 | FR-024, D2 |
| REQ-POST-03 | Rating-only review: counts on the book page, never in the feed; user told before publishing | D2 |
| REQ-POST-04 | One review per user per book | D3a, unique index |
| REQ-POST-05 | Reading update: Started / Progress / Finished; progress 0–100 only for Progress; note ≤ 500 | FR-041, D3 |
| REQ-POST-06 | Started/Progress → Currently Reading; Finished → Read; re-read returns a Read book to Currently Reading; earlier posts kept | FR-041, D3a, ruling C |
| REQ-POST-07 | Compose action labeled **Post** with exactly two options | UX decision #4 |
| REQ-POST-08 | (P1) Edit or delete own reviews | FR-026 |

User stories: **US-006**, **US-013**.

## 3. Screens and flows

UX §1.2 Post action, H2, H3; flows F3 and F4.

## 4. Functional rules

- **[Approved]** Post opens a choice of "Write a review" (H2) and "Post a reading update" (H3). Never labeled "Share". **[Pending visual review #4a]** presentation (menu, popover, bottom sheet).
- **Entry points:** from D2 (book preselected) or from Post (book not chosen).
- **[Approved, I-15] Book picker when opened from Post.** A dialog (sheet on mobile; presentation per UX #4a) with two sections:
  - **Your books:** the user's `shelf_entries` (any status) with book title and author.
  - **Browse books:** the same paginated catalog list and order as D1 (spec 05 component reused).
  - No search field in P0 (FR-019 stays P1). Selecting a book fills H2/H3; the existing-review check runs after selection for H2.
- **Review insert:** `posts(book_id, post_type='review', rating, body)`. Empty text is stored as `null`. A `23505` on `posts_one_review_per_book_idx` means "already reviewed".
- **[Approved rule] Existing review:** before opening H2, check for the user's review of that book. **[Pending visual review #9]** what P0 shows (default: read-only "You've already reviewed this book"). No editing in P0.
- **Reading update insert:** `posts(book_id, post_type='reading_update', update_type, progress_percent, body)`. The `sync_shelf_from_update` trigger sets the shelf; the app never writes the shelf for updates.
- **Progress percentage:** shown only for Progress; **[I-13]** optional per the schema unless design rules otherwise.
- **Shelf preview** on H3 states the outcome, computed from the current shelf row (e.g. "This will move the book to Currently Reading (re-read)").
- **[Wireframing #12]** optional "Re-reading" label derived from posts only.
- **P1 editing:** update only `rating`, `body`, `progress_percent` (column grant); delete own posts.

## 5. Interactions and validation

| Field | Rule | Message |
|---|---|---|
| Rating | Required 1–5, keyboard operable, announced | "Choose a rating" |
| Review text | ≤ 5,000, counter; when empty show the rating-only notice | "Reviews can be up to 5,000 characters" |
| Update type | Required | "Choose an update type" |
| Progress | Integer 0–100, Progress only | "Enter a percentage from 0 to 100" |
| Note | ≤ 500, counter | "Notes can be up to 500 characters" |

Publish disables while publishing; input kept on failure; success returns to the origin (D2 or H1) with a status message.

## 6. Tables and approved functions

`posts`, `shelf_entries` (via trigger), `books`. Triggers: `sync_shelf_from_update`, `set_updated_at`. Feed and book pages read results (specs 05, 07).

## 7. Auth, authorization, RLS

Insert only as self (`author_id` defaults to `auth.uid()`; policy checks it). Clients cannot set counters or `post_type` on update. Visibility of the post follows the author's profile.

## 8. States

UX §7 rows H2, H3: publishing; field errors; failure with input kept; "Review published"; "Update posted"; existing-review state; re-read preview.

## 9. Accessibility and responsive

Star input as a radio group ("3 of 5 stars"); segmented control as a radio group; progress has a text value; the Post options are reachable and dismissible by keyboard, with focus returned to the Post button.

## 10. Dependencies

Specs 01–05 (DISC-2 browse component for the picker). UX #4a and #9 for final presentation.

## 11. Acceptance criteria

- **Given** H2 with no rating, **when** the user publishes, **then** the rating error shows and nothing is saved.
- **Given** a rating and text, **when** published, **then** the review appears on D2 and in H1.
- **Given** a rating and no text, **when** the user is on H2, **then** the rating-only notice is visible; after publishing, the review counts on D2 and does not appear in H1.
- **Given** the user already reviewed the book, **when** they try to review it again (UI or direct insert), **then** no second review exists and the agreed P0 state is shown.
- **Given** a Want to Read book, **when** the user posts Started, **then** the shelf becomes Currently Reading.
- **Given** a Currently Reading book, **when** the user posts Finished, **then** the shelf becomes Read.
- **Given** a Read book, **when** the user posts Started or Progress, **then** the shelf becomes Currently Reading, the preview said "(re-read)", and all earlier updates still appear on P1 and H1.
- **Given** H3 with Started selected, **when** inspected, **then** no progress field is shown and none is sent.
- **Given** the Post action, **when** opened, **then** exactly "Write a review" and "Post a reading update" appear, and the word "Share" appears nowhere.
- **Given** H2 or H3 opened from Post, **when** the picker shows, **then** it lists the user's shelf books and a browsable catalog, has no search field, and choosing a book fills the form.

## 12. Tests

- **Automated:** pgTAP for the post CHECK, unique review index, and shelf trigger including re-read; unit tests for zod and error mapping (23505 → already reviewed); Playwright F3 and F4; axe on H2, H3 and the open Post menu.
- **Manual:** keyboard star input; screen reader on the rating-only notice; mobile keyboard does not cover Publish.

## 13. Exclusions

Free-form posts, resharing, recommending books to users, images in posts, review editing/deletion in P0, multiple reviews per book, drafts.
